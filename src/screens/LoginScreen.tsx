import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import {
  useSpotifyAuth,
  exchangeCodeForTokens,
  isLoggedIn,
} from '../lib/spotify-auth';

type Props = {
  onLoginSuccess: () => void;
};

export default function LoginScreen({ onLoginSuccess }: Props) {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const { request, response, promptAsync, redirectUri } = useSpotifyAuth();

  // Check if already logged in on mount
  useEffect(() => {
    isLoggedIn().then((loggedIn) => {
      if (loggedIn) onLoginSuccess();
      else setChecking(false);
    });
  }, []);

  // Handle Spotify's response after the user approves
  useEffect(() => {
    if (response?.type === 'success') {
      const { code } = response.params;
      const codeVerifier = request?.codeVerifier;

      if (!code || !codeVerifier) {
        Alert.alert('Login failed', 'Missing auth code or verifier.');
        return;
      }

      setLoading(true);
      exchangeCodeForTokens(code, codeVerifier, redirectUri)
        .then(() => onLoginSuccess())
        .catch((err) => {
          Alert.alert('Login failed', err.message);
          setLoading(false);
        });
    } else if (response?.type === 'error') {
      Alert.alert('Login error', response.error?.message ?? 'Unknown error');
    }
  }, [response]);

  if (checking || loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AIDJ</Text>
      <Text style={styles.subtitle}>Your Spotify stats, your way.</Text>

      <TouchableOpacity
        style={[styles.button, !request && styles.buttonDisabled]}
        onPress={() => promptAsync()}
        disabled={!request}
      >
        <Text style={styles.buttonText}>Connect with Spotify</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    color: '#1DB954',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#b3b3b3',
    marginBottom: 48,
  },
  button: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 50,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 16,
  },
});
