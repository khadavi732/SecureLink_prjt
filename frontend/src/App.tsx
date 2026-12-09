import React, { FormEvent, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import AuthInput from './components/AuthInput';

type Screen = 'login' | 'register' | 'reset' | 'home';
type Notice = { kind: 'success' | 'error'; text: string } | null;

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <View style={[styles.brandIcon, compact && styles.brandIconCompact]}>
        <Text style={styles.brandShield}>⬟</Text>
        <Text style={styles.brandLock}>●</Text>
      </View>
      <View>
        <Text style={styles.brandName}>SecureLink</Text>
        <Text style={styles.brandTagline}>Secure Connections. Smarter Learning.</Text>
      </View>
    </View>
  );
}

function BrandPanel({ compact }: { compact: boolean }) {
  return (
    <View style={[styles.brandPanel, compact && styles.brandPanelCompact]}>
      <BrandMark compact={compact} />
      {!compact ? (
        <View style={styles.brandContent}>
          <View style={styles.eyebrow}>
            <Text style={styles.eyebrowDot}>●</Text>
            <Text style={styles.eyebrowText}>Interactive Security Lab</Text>
          </View>
          <Text style={styles.heroTitle}>
            Master Cryptographic{'\n'}Handshakes &amp; MITM Defense
          </Text>
          <Text style={styles.heroDescription}>
            Explore how Alice and Bob establish encrypted channels — and how
            Mallory&apos;s interception attempts are detected in real time.
          </Text>
          <View style={styles.featureRow}>
            <View style={styles.featureCard}>
              <Text style={styles.featureTitle}>Handshake Flow</Text>
              <Text style={styles.featureText}>ECDH Key Exchange Simulation</Text>
            </View>
            <View style={styles.featureCard}>
              <Text style={styles.featureTitle}>Attack Analysis</Text>
              <Text style={styles.featureText}>MITM Detection Labs</Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function NoticeBox({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.notice,
        notice.kind === 'success' ? styles.successNotice : styles.errorNotice,
      ]}
    >
      <Text style={styles.noticeText}>{notice.text}</Text>
    </View>
  );
}

function DemoDashboard({ onLogout }: { onLogout: () => void }) {
  const { width, height } = useWindowDimensions();
  const [activeLab, setActiveLab] = useState<'handshake' | 'mitm' | null>(null);
  const compact = width < 760;

  return (
    <ScrollView
      contentContainerStyle={[styles.dashboardPage, { minHeight: height }]}
    >
      <View
        style={[
          styles.dashboardHeader,
          compact && styles.dashboardHeaderCompact,
        ]}
      >
        <BrandMark compact />
        <View style={styles.dashboardAccount}>
          {!compact ? <Text style={styles.demoBadge}>OFFLINE DEMO</Text> : null}
          <Text style={styles.adminBadge}>ADMIN</Text>
          <button className="logout-button" onClick={onLogout}>
            Log out
          </button>
        </View>
      </View>
      <View
        style={[
          styles.dashboardContent,
          compact && styles.dashboardContentCompact,
        ]}
      >
        <Text style={styles.dashboardEyebrow}>SECURELINK LEARNING LAB</Text>
        <Text style={styles.dashboardTitle}>Welcome, Admin</Text>
        <Text style={styles.dashboardDescription}>
          Explore how secure connections work through these interactive learning
          previews.
        </Text>

        <View style={styles.dashboardStats}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>02</Text>
            <Text style={styles.statLabel}>Learning labs</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>LOCAL</Text>
            <Text style={styles.statLabel}>No backend required</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>DEMO</Text>
            <Text style={styles.statLabel}>Educational preview</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Start Learning</Text>
        <View style={[styles.labGrid, compact && styles.labGridCompact]}>
          <View style={styles.labCard}>
            <View style={styles.labIcon}>
              <Text style={styles.labIconText}>↔</Text>
            </View>
            <Text style={styles.labTag}>SECURE CHANNEL</Text>
            <Text style={styles.labTitle}>Secure Handshake</Text>
            <Text style={styles.labDescription}>
              See how Alice and Bob establish a shared session in a handshake.
            </Text>
            <button
              className="lab-button"
              onClick={() => setActiveLab('handshake')}
            >
              Open Handshake Lab
            </button>
          </View>
          <View style={styles.labCard}>
            <View style={[styles.labIcon, styles.attackIcon]}>
              <Text style={styles.labIconText}>!</Text>
            </View>
            <Text style={styles.labTag}>THREAT AWARENESS</Text>
            <Text style={styles.labTitle}>MITM Defense</Text>
            <Text style={styles.labDescription}>
              Learn where Mallory may intercept a connection and how to spot it.
            </Text>
            <button
              className="lab-button"
              onClick={() => setActiveLab('mitm')}
            >
              Open MITM Lab
            </button>
          </View>
        </View>

        {activeLab ? (
          <View style={styles.labPreview}>
            <Text style={styles.labPreviewLabel}>LAB PREVIEW</Text>
            <Text style={styles.labPreviewTitle}>
              {activeLab === 'handshake'
                ? 'Alice  →  Secure Channel  →  Bob'
                : 'Alice  →  Mallory  →  Bob'}
            </Text>
            <Text style={styles.labPreviewText}>
              {activeLab === 'handshake'
                ? 'A visual walkthrough of a secure handshake. This preview does not perform real cryptography.'
                : 'A visual lesson about man-in-the-middle risks and detection. This preview does not inspect network traffic.'}
            </Text>
            <button
              className="preview-close-button"
              onClick={() => setActiveLab(null)}
            >
              Close preview
            </button>
          </View>
        ) : null}
        <Text style={styles.demoDisclaimer}>
          Demo lokal untuk pembelajaran. Kredensial admin/admin tidak aman untuk
          penggunaan produksi.
        </Text>
      </View>
    </ScrollView>
  );
}

export default function App() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const [screen, setScreen] = useState<Screen>('login');
  const [notice, setNotice] = useState<Notice>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const navigate = (nextScreen: Screen) => {
    setNotice(null);
    setScreen(nextScreen);
  };

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setNotice({ kind: 'error', text: 'Username dan password wajib diisi.' });
      return;
    }

    if (email.trim().toLowerCase() === 'admin' && password === 'admin') {
      setNotice(null);
      setScreen('home');
      setPassword('');
      return;
    }

    setNotice({
      kind: 'error',
      text: 'Mode demo offline hanya menerima username admin dan password admin.',
    });
  };

  const handleRegister = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice({
      kind: 'error',
      text: 'Registrasi tidak tersedia di mode demo offline. Gunakan admin/admin.',
    });
  };

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice({
      kind: 'error',
      text: 'Reset password tidak tersedia di mode demo offline.',
    });
  };

  if (screen === 'home') {
    return (
      <DemoDashboard
        onLogout={() => {
          setScreen('login');
          setEmail('');
          setPassword('');
          setNotice(null);
        }}
      />
    );
  }

  const isReset = screen === 'reset';

  return (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { minHeight: height },
        isReset && styles.resetPage,
        compact && !isReset && styles.mobilePage,
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {isReset ? (
        <View style={styles.resetCard}>
          <BrandMark compact />
          <Text style={styles.formTitle}>Reset Password</Text>
          <Text style={styles.formDescription}>
            Password reset is unavailable in the offline demo.
          </Text>
          <form onSubmit={handleReset}>
            <AuthInput
              label="Email Address"
              leadingIcon="✉"
              placeholder="alex.rivera@university.edu"
              keyboardType="email-address"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />
            <NoticeBox notice={notice} />
            <button className="submit-button" type="submit">
              Send Reset Link
            </button>
          </form>
          <Text style={styles.bottomPrompt}>
            <Text style={styles.linkText} onPress={() => navigate('login')}>
              ‹ Back to Sign In
            </Text>
          </Text>
        </View>
      ) : (
        <>
          <BrandPanel compact={compact} />
          <View style={[styles.authPanel, compact && styles.authPanelCompact]}>
            <View style={styles.authCard}>
              {screen === 'login' ? (
                <>
                  <Text style={styles.formTitle}>Welcome Back</Text>
                  <Text style={styles.formDescription}>
                    Sign in to continue your cybersecurity simulations.
                  </Text>
                  <form onSubmit={handleLogin}>
                    <View style={styles.labelRow}>
                      <Text style={styles.labelSpacer} />
                      <Text style={styles.linkText} onPress={() => navigate('reset')}>
                        Forgot password?
                      </Text>
                    </View>
                    <View style={styles.demoHint}>
                      <Text style={styles.demoHintText}>
                        Demo login: username <Text style={styles.demoCredential}>admin</Text>
                        {'  '}password <Text style={styles.demoCredential}>admin</Text>
                      </Text>
                    </View>
                    <AuthInput
                      label="Username or Email"
                      leadingIcon="♙"
                      placeholder="admin"
                      autoComplete="username"
                      value={email}
                      onChangeText={setEmail}
                    />
                    <AuthInput
                      label="Password"
                      leadingIcon="▣"
                      placeholder="Enter your password"
                      secure
                      autoComplete="current-password"
                      value={password}
                      onChangeText={setPassword}
                    />
                    <View style={styles.rememberRow}>
                      <input className="remember-checkbox" type="checkbox" id="remember" />
                      <label className="remember-label" htmlFor="remember">
                        Keep me signed in
                      </label>
                    </View>
                    <NoticeBox notice={notice} />
                    <button className="submit-button" type="submit">
                      Sign In
                    </button>
                  </form>
                  <Text style={styles.bottomPrompt}>
                    Don&apos;t have an account?{' '}
                    <Text style={styles.linkText} onPress={() => navigate('register')}>
                      Create Account
                    </Text>
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.formTitle}>Create Your Account</Text>
                  <Text style={styles.formDescription}>
                    Join SecureLink and explore interactive security labs.
                  </Text>
                  <form onSubmit={handleRegister}>
                    <AuthInput
                      label="Full Name"
                      leadingIcon="♙"
                      placeholder="Alex Rivera"
                      autoComplete="name"
                      value={name}
                      onChangeText={setName}
                    />
                    <AuthInput
                      label="Email Address"
                      leadingIcon="✉"
                      placeholder="alex.rivera@university.edu"
                      keyboardType="email-address"
                      autoComplete="email"
                      value={email}
                      onChangeText={setEmail}
                    />
                    <AuthInput
                      label="Password"
                      leadingIcon="▣"
                      placeholder="Create a password"
                      secure
                      autoComplete="new-password"
                      value={password}
                      onChangeText={setPassword}
                    />
                    <AuthInput
                      label="Confirm Password"
                      leadingIcon="▣"
                      placeholder="Re-enter your password"
                      secure
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                    <NoticeBox notice={notice} />
                    <button className="submit-button" type="submit">
                      Create Account
                    </button>
                  </form>
                  <Text style={styles.bottomPrompt}>
                    Already have an account?{' '}
                    <Text style={styles.linkText} onPress={() => navigate('login')}>
                      Sign In
                    </Text>
                  </Text>
                </>
              )}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    minHeight: '100%',
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#08143B',
  },
  resetPage: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  mobilePage: { flexDirection: 'column' },
  brandPanel: {
    width: '50%',
    minHeight: '100%',
    paddingHorizontal: 48,
    paddingVertical: 34,
    backgroundColor: '#0B1947',
    borderRightWidth: 1,
    borderRightColor: '#1C2A5D',
    justifyContent: 'space-between',
  },
  brandPanelCompact: {
    width: '100%',
    minHeight: 82,
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderRightWidth: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#1C2A5D',
    justifyContent: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#1F37C9',
    borderWidth: 1,
    borderColor: '#546EFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandIconCompact: { width: 30, height: 30, borderRadius: 9 },
  brandShield: { color: '#AFC2FF', fontSize: 20, lineHeight: 24 },
  brandLock: {
    color: '#FFFFFF',
    fontSize: 8,
    position: 'absolute',
    top: 11,
  },
  brandName: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  brandTagline: { color: '#96A6D3', fontSize: 8, marginTop: 2 },
  brandContent: { maxWidth: 490, alignSelf: 'center', width: '100%', marginBottom: 30 },
  eyebrow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#12245A',
    borderWidth: 1,
    borderColor: '#263B7A',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginBottom: 18,
  },
  eyebrowDot: { color: '#7192FF', fontSize: 8 },
  eyebrowText: { color: '#B9C9F7', fontSize: 9 },
  heroTitle: { color: '#F6F8FF', fontSize: 27, fontWeight: '700', lineHeight: 35 },
  heroDescription: {
    color: '#A7B6DC',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 12,
    maxWidth: 420,
  },
  featureRow: { flexDirection: 'row', gap: 10, marginTop: 22 },
  featureCard: {
    flex: 1,
    backgroundColor: '#0E1D50',
    borderWidth: 1,
    borderColor: '#273C7A',
    borderRadius: 9,
    padding: 12,
  },
  featureTitle: { color: '#D7E1FF', fontSize: 10, fontWeight: '600' },
  featureText: { color: '#91A3D2', fontSize: 9, marginTop: 5 },
  authPanel: {
    width: '50%',
    minHeight: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 28,
    backgroundColor: '#08143B',
  },
  authPanelCompact: { width: '100%', minHeight: 0, flex: 1, padding: 20 },
  authCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#0C1945',
    borderWidth: 1,
    borderColor: '#1E306A',
    borderRadius: 12,
    padding: 22,
  },
  resetCard: {
    width: '100%',
    maxWidth: 430,
    backgroundColor: '#0C1945',
    borderWidth: 1,
    borderColor: '#1E306A',
    borderRadius: 12,
    padding: 24,
  },
  formTitle: { color: '#F4F6FF', fontSize: 21, fontWeight: '700', marginBottom: 5 },
  formDescription: {
    color: '#9BAAD2',
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 20,
  },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: -1 },
  labelSpacer: { height: 0 },
  linkText: { color: '#91A8FF', fontSize: 10, fontWeight: '600' },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 16,
    gap: 7,
  },
  notice: { borderRadius: 6, borderWidth: 1, padding: 9, marginBottom: 12 },
  successNotice: { backgroundColor: '#102E43', borderColor: '#1D765F' },
  errorNotice: { backgroundColor: '#351B37', borderColor: '#80425F' },
  noticeText: { color: '#D8E5FF', fontSize: 11, lineHeight: 16 },
  bottomPrompt: {
    color: '#A0AED2',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 18,
  },
  demoHint: {
    backgroundColor: '#101F51',
    borderWidth: 1,
    borderColor: '#263B7A',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 14,
  },
  demoHintText: { color: '#A8B8E5', fontSize: 10 },
  demoCredential: { color: '#FFFFFF', fontWeight: '700' },
  dashboardPage: {
    flexGrow: 1,
    backgroundColor: '#08143B',
    paddingBottom: 30,
  },
  dashboardHeader: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#1C2A5D',
    backgroundColor: '#0B1947',
  },
  dashboardHeaderCompact: { paddingHorizontal: 16, minHeight: 68 },
  dashboardAccount: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  demoBadge: {
    color: '#96A6D3',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  adminBadge: {
    color: '#DCE7FF',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#17275C',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dashboardContent: {
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
    paddingHorizontal: 36,
    paddingTop: 46,
  },
  dashboardContentCompact: { paddingHorizontal: 20, paddingTop: 30 },
  dashboardEyebrow: {
    color: '#8EA7FF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  dashboardTitle: {
    color: '#F6F8FF',
    fontSize: 30,
    fontWeight: '700',
    marginTop: 9,
  },
  dashboardDescription: {
    color: '#A7B6DC',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 550,
  },
  dashboardStats: { flexDirection: 'row', gap: 12, marginTop: 28 },
  statCard: {
    flex: 1,
    backgroundColor: '#0C1945',
    borderWidth: 1,
    borderColor: '#1E306A',
    borderRadius: 9,
    padding: 16,
  },
  statValue: { color: '#F3F6FF', fontSize: 19, fontWeight: '700' },
  statLabel: { color: '#9BAAD2', fontSize: 10, marginTop: 5 },
  sectionTitle: {
    color: '#F4F6FF',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 34,
    marginBottom: 14,
  },
  labGrid: { flexDirection: 'row', gap: 14 },
  labGridCompact: { flexDirection: 'column' },
  labCard: {
    flex: 1,
    backgroundColor: '#0C1945',
    borderWidth: 1,
    borderColor: '#1E306A',
    borderRadius: 10,
    padding: 18,
  },
  labIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C2C79',
    marginBottom: 14,
  },
  attackIcon: { backgroundColor: '#48254B' },
  labIconText: { color: '#C6D3FF', fontSize: 18, fontWeight: '700' },
  labTag: { color: '#91A8FF', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  labTitle: { color: '#F4F6FF', fontSize: 16, fontWeight: '700', marginTop: 6 },
  labDescription: {
    color: '#A7B6DC',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
    marginBottom: 16,
    minHeight: 34,
  },
  labPreview: {
    backgroundColor: '#101F51',
    borderWidth: 1,
    borderColor: '#344A91',
    borderRadius: 9,
    padding: 18,
    marginTop: 18,
  },
  labPreviewLabel: { color: '#91A8FF', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  labPreviewTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
  },
  labPreviewText: {
    color: '#B5C2E5',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
    marginBottom: 14,
  },
  demoDisclaimer: {
    color: '#7889B6',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 24,
  },
});
