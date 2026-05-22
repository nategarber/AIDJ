import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { clearTokens, getValidAccessToken } from '../lib/spotify-auth';

type Props = {
  onLogout: () => void;
};

type SpotifyUser = {
  display_name: string;
  email: string;
  images: { url: string }[];
};

export default function HomeScreen({ onLogout }: Props) {
  const [user, setUser] = useState<SpotifyUser | null>(null);

  useEffect(() => {
    fetchUser();
  }, []);

  async function fetchUser() {
    const token = await getValidAccessToken();
    if (!token) return;

    const res = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data);
    }
  }

  async function handleLogout() {
    await clearTokens();
    onLogout();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>AIDJ</Text>
      {user && (
        <Text style={styles.welcome}>Welcome, {user.display_name}</Text>
      )}
      <Text style={styles.note}>
        Phase 1 complete. Stats screens coming next.
      </Text>
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Disconnect Spotify</Text>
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
  welcome: {
    fontSize: 20,
    color: '#fff',
    marginBottom: 16,
  },
  note: {
    fontSize: 14,
    color: '#b3b3b3',
    textAlign: 'center',
    marginBottom: 48,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#b3b3b3',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 50,
  },
  logoutText: {
    color: '#b3b3b3',
    fontSize: 14,
  },
});
