import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { LEVELS } from '../config/levels';

interface MenuScreenProps {
  onStartGame: (level: number) => void;
  onOpenShop: () => void;
}

export default function MenuScreen({ onStartGame, onOpenShop }: MenuScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>SPACE RUNNER</Text>
        <Text style={styles.subtitle}>Navigate through space obstacles!</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.levelsSection}>
          <Text style={styles.sectionTitle}>Select Level</Text>
          {LEVELS.map((level) => (
            <TouchableOpacity
              key={level.id}
              style={[
                styles.levelButton,
                level.difficulty === 'easy' && styles.easyLevel,
                level.difficulty === 'medium' && styles.mediumLevel,
                level.difficulty === 'hard' && styles.hardLevel,
              ]}
              onPress={() => onStartGame(level.id)}
            >
              <View style={styles.levelInfo}>
                <Text style={styles.levelName}>{level.name}</Text>
                <Text style={styles.levelDifficulty}>
                  {level.difficulty.toUpperCase()}
                </Text>
                <Text style={styles.levelTarget}>
                  Target Score: {level.targetScore}
                </Text>
              </View>
              <View style={styles.difficultyIndicator}>
                <Text style={styles.playButton}>▶</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.shopButton} onPress={onOpenShop}>
          <Text style={styles.shopButtonText}>🛒 SHOP</Text>
        </TouchableOpacity>

        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>How to Play:</Text>
          <Text style={styles.instructionsText}>• Tap to jump over obstacles</Text>
          <Text style={styles.instructionsText}>• Collect coins for points</Text>
          <Text style={styles.instructionsText}>• Avoid asteroids and space debris</Text>
          <Text style={styles.instructionsText}>• Reach the target score to win!</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 2,
    borderBottomColor: '#1a1a2e',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#00d4ff',
    textShadowColor: '#0066cc',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  levelsSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  levelButton: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#333',
  },
  easyLevel: {
    borderColor: '#4CAF50',
  },
  mediumLevel: {
    borderColor: '#FF9800',
  },
  hardLevel: {
    borderColor: '#F44336',
  },
  levelInfo: {
    flex: 1,
  },
  levelName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  levelDifficulty: {
    fontSize: 14,
    color: '#888',
    marginBottom: 5,
  },
  levelTarget: {
    fontSize: 14,
    color: '#00d4ff',
  },
  difficultyIndicator: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 50,
  },
  playButton: {
    fontSize: 24,
    color: '#00d4ff',
  },
  shopButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 30,
  },
  shopButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  instructions: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 20,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 15,
  },
  instructionsText: {
    fontSize: 16,
    color: '#ccc',
    marginBottom: 8,
    lineHeight: 24,
  },
});