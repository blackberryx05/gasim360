
import React, { useState, useEffect } from 'react';

import {
    StyleSheet,
    View,
    ActivityIndicator,
} from 'react-native';

import { supabase } from '../../lib/supabase';

import AuthScreen from '../../screens/AuthScreen';
import DashboardScreen from '../../screens/DashboardScreen';


// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function Page() {

    // Estado de autenticación

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);


    // ========================================================
    // ESCUCHAR CAMBIOS DE AUTENTICACIÓN
    // ========================================================

    useEffect(() => {

        // Consultar sesión existente

        supabase.auth.getSession().then(({ data: { session } }) => {

            setSession(session);
            setLoading(false);

        });


        // Escuchar cambios de sesión

        const { data: authListener } =
            supabase.auth.onAuthStateChange((_event, session) => {

                setSession(session);
                setLoading(false);

            });


        // Limpiar suscripción

        return () => {

            authListener.subscription.unsubscribe();

        };

    }, []);


    // ========================================================
    // PANTALLA DE CARGA
    // ========================================================

    if (loading) {

        return (

            <View style={styles.loadingContainer}>

                <ActivityIndicator
                    size="large"
                    color="#38BDF8"
                />

            </View>

        );

    }


    // ========================================================
    // CONTROL DE NAVEGACIÓN
    // ========================================================

    // Si no existe sesión, mostrar autenticación.

    if (!session) {

        return <AuthScreen />;

    }


    // Si existe sesión, mostrar el Dashboard.

    return <DashboardScreen session={session} />;

}


// ============================================================
// ESTILOS
// ============================================================

const styles = StyleSheet.create({

    loadingContainer: {

        flex: 1,

        backgroundColor: '#0F172A',

        justifyContent: 'center',

        alignItems: 'center',

    },

});
