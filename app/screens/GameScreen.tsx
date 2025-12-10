import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  AppState,
  AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLevelById } from '../config/levels';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface GameScreenProps {
  levelId: number;
  onLevelComplete: () => void;
  onGameOver: () => void;
  onExit: () => void;
}

interface GameObject {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'obstacle' | 'coin';
}

interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  velocityY: number;
  isJumping: boolean;
}

export default function GameScreen({ levelId, onLevelComplete, onGameOver, onExit }: GameScreenProps) {
  const level = getLevelById(levelId);
  const [gameState, setGameState] = useState<'playing' | 'paused' | 'gameOver' | 'levelComplete'>('playing');
  const [score, setScore] = useState<number>(0);
  const [coins, setCoins] = useState<number>(0);
  const [player, setPlayer] = useState<Player>({
    x: 50,
    y: screenHeight - 200,
    width: 40,
    height: 40,
    velocityY: 0,
    isJumping: false,
  });
  const [objects, setObjects] = useState<GameObject[]>([]);
  const [gameSpeed, setGameSpeed] = useState<number>(2);

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const lastSpawnRef = useRef<number>(0);
  const gameStartTimeRef = useRef<number>(Date.now());
  const playerAnimRef = useRef(new Animated.Value(0));

  // Derive game settings from level properties
  const getGameSettings = useCallback(() => {
    const baseSpeed = 2;
    const baseSpawnRate = 2000;
    
    switch (level.difficulty) {
      case 'easy':
        return {
          speed: baseSpeed,
          spawnRate: baseSpawnRate,
          obstacleChance: 0.7,
        };
      case 'medium':
        return {
          speed: baseSpeed * 1.5,
          spawnRate: baseSpawnRate * 0.8,
          obstacleChance: 0.6,
        };
      case 'hard':
        return {
          speed: baseSpeed * 2,
          spawnRate: baseSpawnRate * 0.6,
          obstacleChance: 0.5,
        };
      default:
        return {
          speed: baseSpeed,
          spawnRate: baseSpawnRate,
          obstacleChance: 0.7,
        };
    }
  }, [level.difficulty]);

  // Handle app state changes for pause/resume
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (gameState === 'playing') {
          setGameState('paused');
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [gameState]);

  // Game loop
  useEffect(() => {
    if (gameState === 'playing') {
      gameLoopRef.current = setInterval(() => {
        updateGame();
      }, 16); // ~60 FPS
    } else {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameState, player, objects]);

  // Pan responder for touch controls
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => gameState === 'playing',
    onMoveShouldSetPanResponder: () => false,
    onPanResponderGrant: () => {
      jump();
    },
  });

  const jump = useCallback(() => {
    if (gameState === 'playing' && !player.isJumping) {
      setPlayer(prev => ({
        ...prev,
        velocityY: -15,
        isJumping: true,
      }));

      // Animate jump
      Animated.sequence([
        Animated.timing(playerAnimRef.current, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(playerAnimRef.current, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [gameState, player.isJumping]);

  const updateGame = useCallback(() => {
    const settings = getGameSettings();
    const now = Date.now();

    // Update player physics
    setPlayer(prev => {
      const groundY = screenHeight - 200;
      let newY = prev.y + prev.velocityY;
      let newVelocityY = prev.velocityY + 0.8; // gravity
      let newIsJumping = prev.isJumping;

      // Ground collision
      if (newY >= groundY) {
        newY = groundY;
        newVelocityY = 0;
        newIsJumping = false;
      }

      return {
        ...prev,
        y: newY,
        velocityY: newVelocityY,
        isJumping: newIsJumping,
      };
    });

    // Spawn new objects
    if (now - lastSpawnRef.current > settings.spawnRate) {
      const shouldSpawnObstacle = Math.random() < settings.obstacleChance;
      const newObject: GameObject = {
        id: `obj_${now}`,
        x: screenWidth,
        y: shouldSpawnObstacle ? screenHeight - 200 : screenHeight - 250,
        width: 30,
        height: 30,
        type: shouldSpawnObstacle ? 'obstacle' : 'coin',
      };

      setObjects(prev => [...prev, newObject]);
      lastSpawnRef.current = now;
    }

    // Update objects position
    setObjects(prev => prev
      .map(obj => ({ ...obj, x: obj.x - settings.speed }))
      .filter(obj => obj.x > -50) // Remove off-screen objects
    );

    // Check collisions
    setObjects(prev => {
      const newObjects = [...prev];
      let scoreIncrease = 0;
      let coinsIncrease = 0;
      let collision = false;

      for (let i = newObjects.length - 1; i >= 0; i--) {
        const obj = newObjects[i];
        
        // Simple AABB collision detection
        if (
          player.x < obj.x + obj.width &&
          player.x + player.width > obj.x &&
          player.y < obj.y + obj.height &&
          player.y + player.height > obj.y
        ) {
          if (obj.type === 'coin') {
            scoreIncrease += 10;
            coinsIncrease += 1;
            newObjects.splice(i, 1);
          } else if (obj.type === 'obstacle') {
            collision = true;
            break;
          }
        }
      }

      // Update score and coins
      if (scoreIncrease > 0) {
        setScore(prev => prev + scoreIncrease);
        setCoins(prev => prev + coinsIncrease);
      }

      // Handle collision
      if (collision) {
        setGameState('gameOver');
        return prev;
      }

      return newObjects;
    });

    // Check level completion
    if (score >= level.targetScore) {
      setGameState('levelComplete');
    }

    // Increase game speed over time
    const elapsedTime = (now - gameStartTimeRef.current) / 1000;
    const newSpeed = Math.min(settings.speed + elapsedTime * 0.1, settings.speed * 2);
    setGameSpeed(newSpeed);
  }, [player, score, level.targetScore, getGameSettings]);

  const pauseGame = () => {
    setGameState('paused');
  };

  const resumeGame = () => {
    setGameState('playing');
  };

  const restartGame = () => {
    setScore(0);
    setCoins(0);
    setObjects([]);
    setPlayer({
      x: 50,
      y: screenHeight - 200,
      width: 40,
      height: 40,
      velocityY: 0,
      isJumping: false,
    });
    gameStartTimeRef.current = Date.now();
    lastSpawnRef.current = 0;
    setGameState('playing');
  };

  const handleExit = () => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    onExit();
  };

  const handleGameOver = () => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    onGameOver();
  };

  const handleLevelComplete = () => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    onLevelComplete();
  };

  // Render game over overlay
  if (gameState === 'gameOver') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.overlay}>
          <Text style={styles.overlayTitle}>Game Over!</Text>
          <Text style={styles.overlayScore}>Final Score: {score}</Text>
          <Text style={styles.overlayCoins}>Coins Collected: {coins}</Text>
          <View style={styles.overlayButtons}>
            <TouchableOpacity style={styles.button} onPress={restartGame}>
              <Text style={styles.buttonText}>Restart</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={handleGameOver}>
              <Text style={styles.buttonText}>Menu</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Render level complete overlay
  if (gameState === 'levelComplete') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.overlay}>
          <Text style={styles.overlayTitle}>Level Complete!</Text>
          <Text style={styles.overlayScore}>Final Score: {score}</Text>
          <Text style={styles.overlayCoins}>Coins Collected: {coins}</Text>
          <Text style={styles.overlayBonus}>+50 Bonus Coins!</Text>
          <View style={styles.overlayButtons}>
            <TouchableOpacity style={styles.button} onPress={handleLevelComplete}>
              <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Render pause overlay
  if (gameState === 'paused') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.overlay}>
          <Text style={styles.overlayTitle}>Paused</Text>
          <Text style={styles.overlayScore}>Score: {score}</Text>
          <View style={styles.overlayButtons}>
            <TouchableOpacity style={styles.button} onPress={resumeGame}>
              <Text style={styles.buttonText}>Resume</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={restartGame}>
              <Text style={styles.buttonText}>Restart</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={handleExit}>
              <Text style={styles.buttonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Main game render
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.gameArea} {...panResponder.panHandlers}>
        {/* Stars background */}
        <View style={styles.stars}>
          {Array.from({ length: 50 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.star,
                {
                  left: Math.random() * screenWidth,
                  top: Math.random() * screenHeight,
                  opacity: Math.random() * 0.8 + 0.2,
                },
              ]}
            />
          ))}
        </View>

        {/* Player */}
        <Animated.View
          style={[
            styles.player,
            {
              left: player.x,
              top: player.y,
              transform: [
                {
                  scale: playerAnimRef.current.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.2],
                  }),
                },
              ],
            },
          ]}
        />

        {/* Game objects */}
        {objects.map(obj => (
          <View
            key={obj.id}
            style={[
              obj.type === 'obstacle' ? styles.obstacle : styles.coin,
              {
                left: obj.x,
                top: obj.y,
                width: obj.width,
                height: obj.height,
              },
            ]}
          />
        ))}

        {/* Ground */}
        <View style={styles.ground} />
      </View>

      {/* UI */}
      <View style={styles.ui}>
        <View style={styles.topUI}>
          <Text style={styles.levelText}>{level.name}</Text>
          <TouchableOpacity style={styles.pauseButton} onPress={pauseGame}>
            <Text style={styles.pauseButtonText}>⏸</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.bottomUI}>
          <Text style={styles.scoreText}>Score: {score}/{level.targetScore}</Text>
          <Text style={styles.coinsText}>Coins: {coins}</Text>
        </View>
      </View>

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>Tap to jump!</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  gameArea: {
    flex: 1,
    position: 'relative',
  },
  stars: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  star: {
    position: 'absolute',
    width: 2,
    height: 2,
    backgroundColor: '#fff',
    borderRadius: 1,
  },
  player: {
    position: 'absolute',
    backgroundColor: '#00d4ff',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#0099cc',
  },
  obstacle: {
    position: 'absolute',
    backgroundColor: '#ff4444',
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#cc0000',
  },
  coin: {
    position: 'absolute',
    backgroundColor: '#ffdd44',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#ccaa00',
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: '#1a1a2e',
    borderTopWidth: 2,
    borderTopColor: '#333',
  },
  ui: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'box-none',
  },
  topUI: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
  },
  levelText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  pauseButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseButtonText: {
    fontSize: 20,
    color: '#fff',
  },
  bottomUI: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 10,
    borderRadius: 8,
  },
  coinsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffdd44',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 10,
    borderRadius: 8,
  },
  instructions: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  instructionText: {
    fontSize: 14,
    color: '#888',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 8,
    borderRadius: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  overlayTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 20,
    textAlign: 'center',
  },
  overlayScore: {
    fontSize: 20,
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  overlayCoins: {
    fontSize: 18,
    color: '#ffdd44',
    marginBottom: 10,
    textAlign: 'center',
  },
  overlayBonus: {
    fontSize: 18,
    color: '#4CAF50',
    marginBottom: 30,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  overlayButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 15,
  },
  button: {
    backgroundColor: '#00d4ff',
    borderRadius: 8,
    paddingHorizontal: 30,
    paddingVertical: 15,
    minWidth: 100,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
});