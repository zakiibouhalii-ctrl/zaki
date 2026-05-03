import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLangStore, useAuthStore } from '../../store';
import { sendOTP, verifyOTP } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

// ─── SCREEN LOGIN ────────────────────────────────────────────────
export function LoginScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('buyer');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) { Alert.alert('', t('errors.required')); return; }
    setLoading(true);
    try {
      await sendOTP('+213' + (digits.startsWith('0') ? digits.slice(1) : digits));
      navigation.navigate('OTP', { phone: '+213' + (digits.startsWith('0') ? digits.slice(1) : digits), role });
    } catch {
      Alert.alert('', t('errors.network'));
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.logo}>matra<Text style={{ color: colors.orange }}>mich</Text></Text>
          <Text style={styles.tagline}>Ne jette plus. Sauve.</Text>
        </View>

        <View style={styles.card}>
          <Text style={[styles.title, isRTL && styles.rtl]}>{t('auth.phoneTitle')}</Text>
          <Text style={[styles.sub, isRTL && styles.rtl]}>{t('auth.phoneSub')}</Text>

          <View style={[styles.phoneRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.prefix}>
              <Text style={styles.prefixText}>🇩🇿 +213</Text>
            </View>
            <TextInput
              style={[styles.input, isRTL && { textAlign: 'right' }]}
              placeholder={t('auth.placeholder')}
              placeholderTextColor={colors.textHint}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>

          <Text style={[styles.roleLabel, isRTL && styles.rtl]}>{t('auth.typeTitle')}</Text>
          <View style={[styles.roleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {['buyer', 'seller'].map((r) => (
              <TouchableOpacity
                key={r} style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                onPress={() => setRole(r)} activeOpacity={0.8}
              >
                <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                  {t(`auth.${r}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.7 }]} onPress={handleSend} disabled={loading} activeOpacity={0.85}>
            {loading
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.btnText}>{t('auth.send')}</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── SCREEN OTP ──────────────────────────────────────────────────
export function OTPScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { setUser, setToken } = useAuthStore();
  const { phone, role } = route.params;
  const [code, setCode] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputs = useRef([]);

  const handleChange = (val, i) => {
    const newCode = [...code];
    newCode[i] = val;
    setCode(newCode);
    if (val && i < 3) inputs.current[i + 1]?.focus();
    if (!val && i > 0) inputs.current[i - 1]?.focus();
    if (newCode.every(c => c !== '') && newCode.join('').length === 4) {
      verify(newCode.join(''));
    }
  };

  const verify = async (otp) => {
    setLoading(true);
    try {
      const res = await verifyOTP(phone, otp, role);
      setToken(res.data.token);
      setUser(res.data.user);
      navigation.replace('Main');
    } catch {
      Alert.alert('', t('errors.generic'));
      setCode(['', '', '', '']);
      inputs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.logo}>matra<Text style={{ color: colors.orange }}>mich</Text></Text>
        </View>

        <View style={styles.card}>
          <Text style={[styles.title, isRTL && styles.rtl]}>{t('auth.otpTitle')}</Text>
          <Text style={[styles.sub, isRTL && styles.rtl]}>{t('auth.otpSub')} {phone}</Text>

          <View style={styles.otpRow}>
            {code.map((c, i) => (
              <TextInput
                key={i}
                ref={(el) => (inputs.current[i] = el)}
                style={[styles.otpInput, c && styles.otpInputFilled]}
                value={c}
                onChangeText={(v) => handleChange(v.slice(-1), i)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
              />
            ))}
          </View>

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.7 }]} onPress={() => verify(code.join(''))} disabled={loading || code.some(c => !c)} activeOpacity={0.85}>
            {loading
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.btnText}>{t('auth.verify')}</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity onPress={() => sendOTP(phone)} style={{ marginTop: spacing.md }}>
            <Text style={[styles.resend, isRTL && styles.rtl]}>{t('auth.resend')}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  header: { alignItems: 'center', paddingVertical: spacing.xxl },
  logo: { fontSize: 32, fontWeight: '700', color: colors.white },
  tagline: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4 },
  card: { flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.xl, paddingTop: spacing.xxl },
  title: { fontSize: 20, fontWeight: '700', color: colors.black, marginBottom: 6 },
  sub: { fontSize: 13, color: colors.gray, marginBottom: spacing.xl },
  rtl: { textAlign: 'right' },
  phoneRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  prefix: { backgroundColor: colors.lightGray, borderRadius: radius.sm, padding: spacing.md, justifyContent: 'center', borderWidth: 0.5, borderColor: colors.border },
  prefixText: { fontSize: 14, fontWeight: '600', color: colors.black },
  input: { flex: 1, backgroundColor: colors.lightGray, borderRadius: radius.sm, padding: spacing.md, fontSize: 15, color: colors.black, borderWidth: 0.5, borderColor: colors.border },
  roleLabel: { fontSize: 13, fontWeight: '600', color: colors.gray, marginBottom: spacing.sm },
  roleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  roleBtn: { flex: 1, padding: spacing.md, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.lightGray },
  roleBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  roleBtnText: { fontSize: 14, fontWeight: '600', color: colors.gray },
  roleBtnTextActive: { color: colors.primaryDark },
  btn: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center', ...shadow.md },
  btnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.xl },
  otpInput: { width: 60, height: 60, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, fontSize: 24, fontWeight: '700', color: colors.black, backgroundColor: colors.lightGray, textAlign: 'center' },
  otpInputFilled: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  resend: { color: colors.primary, fontSize: 14, fontWeight: '500', textAlign: 'center' },
});
