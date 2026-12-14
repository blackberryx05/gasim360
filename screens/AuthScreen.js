
import React, { useState } from 'react';

import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';

import { supabase } from '../lib/supabase';


// ============================================================
// 1. COMPONENTE PRINCIPAL
// ============================================================

export default function AuthScreen() {

    // Estados del formulario
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [nombreNegocio, setNombreNegocio] = useState('');

    // Estados de autenticación
    const [isRegistering, setIsRegistering] = useState(false);
    const [loading, setLoading] = useState(false);


    // ========================================================
    // 2. INICIAR SESIÓN
    // ========================================================

    const handleLogin = async () => {

        if (!email.trim() || !password) {
            Alert.alert(
                'Error',
                'Por favor ingresa correo y contraseña.'
            );
            return;
        }

        setLoading(true);

        try {

            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password: password,
            });

            if (error) {
                Alert.alert(
                    'Error al iniciar sesión',
                    error.message
                );
            }

        } catch (error) {

            Alert.alert(
                'Error',
                'Ocurrió un problema al iniciar sesión.'
            );

        } finally {

            setLoading(false);

        }
    };


    // ========================================================
    // 3. REGISTRO DE USUARIO Y NEGOCIO
    // ========================================================

    const handleRegister = async () => {

        if (!email.trim() || !password || !nombreNegocio.trim()) {
            Alert.alert(
                'Error',
                'Por favor completa todos los campos, incluido el nombre de tu negocio.'
            );
            return;
        }

        if (password.length < 6) {
            Alert.alert(
                'Contraseña inválida',
                'La contraseña debe tener al menos 6 caracteres.'
            );
            return;
        }

        setLoading(true);

        try {

            // A. Crear usuario en Supabase Auth

            const { data: authData, error: authError } =
                await supabase.auth.signUp({
                    email: email.trim(),
                    password: password,
                });

            if (authError) {
                Alert.alert(
                    'Error en el registro',
                    authError.message
                );
                return;
            }

            // B. Crear el negocio asociado al usuario

            if (authData?.user) {

                // Si Supabase requiere confirmación de correo,
                // la sesión puede no estar disponible todavía.

                if (!authData.session) {
                    Alert.alert(
                        'Confirma tu correo',
                        'Tu cuenta fue creada. Confirma tu dirección de correo electrónico para continuar. El negocio se creará después de iniciar sesión.'
                    );
                    return;
                }

                const { error: negocioError } = await supabase
                    .from('negocios')
                    .insert([
                        {
                            propietario_id: authData.user.id,
                            nombre: nombreNegocio.trim(),
                        },
                    ]);

                if (negocioError) {
                    Alert.alert(
                        'Error al crear el negocio',
                        negocioError.message
                    );
                    return;
                }

                Alert.alert(
                    '¡Bienvenido a GASIM 360!',
                    'Tu cuenta y negocio han sido registrados con éxito.'
                );

            }

        } catch (error) {

            Alert.alert(
                'Error',
                'Ocurrió un problema durante el registro.'
            );

        } finally {

            setLoading(false);

        }
    };


    // ========================================================
    // 4. INTERFAZ DE USUARIO
    // ========================================================

    return (

        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >

                <View style={styles.card}>

                    {/* Encabezado */}

                    <Text style={styles.title}>
                        GASIM 360
                    </Text>

                    <Text style={styles.subtitle}>
                        Sistema de gestión empresarial
                    </Text>


                    {/* Formulario */}

                    <View style={styles.inputContainer}>

                        <Text style={styles.label}>
                            Correo electrónico
                        </Text>

                        <TextInput
                            style={styles.input}
                            placeholder="ejemplo@correo.com"
                            placeholderTextColor="#94A3B8"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                    </View>


                    <View style={styles.inputContainer}>

                        <Text style={styles.label}>
                            Contraseña
                        </Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Ingresa tu contraseña"
                            placeholderTextColor="#94A3B8"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            autoCapitalize="none"
                        />

                    </View>


                    {/* Campo exclusivo de registro */}

                    {isRegistering && (

                        <View style={styles.inputContainer}>

                            <Text style={styles.label}>
                                Nombre del negocio
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Nombre de tu empresa"
                                placeholderTextColor="#94A3B8"
                                value={nombreNegocio}
                                onChangeText={setNombreNegocio}
                                autoCapitalize="words"
                            />

                        </View>

                    )}


                    {/* Botón principal */}

                    <TouchableOpacity
                        style={[
                            styles.buttonPrimary,
                            loading && styles.buttonDisabled
                        ]}
                        onPress={isRegistering ? handleRegister : handleLogin}
                        disabled={loading}
                    >

                        {loading ? (

                            <ActivityIndicator color="#FFFFFF" />

                        ) : (

                            <Text style={styles.buttonText}>
                                {isRegistering
                                    ? 'Crear cuenta'
                                    : 'Iniciar sesión'}
                            </Text>

                        )}

                    </TouchableOpacity>


                    {/* Cambiar entre registro e inicio de sesión */}

                    <TouchableOpacity
                        style={styles.buttonSecondary}
                        onPress={() => setIsRegistering(!isRegistering)}
                        disabled={loading}
                    >

                        <Text style={styles.buttonSecondaryText}>
                            {isRegistering
                                ? '¿Ya tienes una cuenta? Inicia sesión'
                                : '¿No tienes cuenta? Regístrate'}
                        </Text>

                    </TouchableOpacity>

                </View>

            </ScrollView>

        </KeyboardAvoidingView>

    );

}


// ============================================================
// 5. ESTILOS
// ============================================================

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },

    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 20,
    },

    card: {
        backgroundColor: '#1E293B',
        borderRadius: 16,
        padding: 24,

        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 5,
    },

    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#38BDF8',
        textAlign: 'center',
    },

    subtitle: {
        fontSize: 14,
        color: '#94A3B8',
        textAlign: 'center',
        marginBottom: 24,
        marginTop: 4,
    },

    inputContainer: {
        marginBottom: 16,
    },

    label: {
        color: '#E2E8F0',
        fontSize: 14,
        marginBottom: 6,
        fontWeight: '600',
    },

    input: {
        backgroundColor: '#334155',
        color: '#FFFFFF',
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
    },

    buttonPrimary: {
        backgroundColor: '#0284C7',
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8,
    },

    buttonDisabled: {
        opacity: 0.6,
    },

    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },

    buttonSecondary: {
        marginTop: 16,
        alignItems: 'center',
    },

    buttonSecondaryText: {
        color: '#38BDF8',
        fontSize: 14,
    },

});
