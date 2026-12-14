
import React, { useState, useEffect } from 'react';

import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    StatusBar,
    ActivityIndicator,
    Alert,
} from 'react-native';

import { supabase } from '../lib/supabase';


// ============================================================
// 1. COMPONENTE PRINCIPAL
// ============================================================

export default function DashboardScreen({ session }) {

    // ========================================================
    // 2. ESTADOS
    // ========================================================

    const [negocio, setNegocio] = useState(null);
    const [loading, setLoading] = useState(true);

    // Métricas financieras

    const [metricas, setMetricas] = useState({
        ventasHoy: 0,
        dineroCaja: 0,
        totalPorCobrar: 0,
        gananciaEstimada: null,
    });


    // ========================================================
    // 3. FORMATO DE MONEDA
    // ========================================================

    const formatoMoneda = (valor) => {

        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            maximumFractionDigits: 0,
        }).format(valor || 0);

    };


    // ========================================================
    // 4. CARGAR DATOS DEL DASHBOARD
    // ========================================================

    useEffect(() => {

        if (session?.user?.id) {
            cargarDatosDashboard();
        }

    }, [session?.user?.id]);


    const cargarDatosDashboard = async () => {

        setLoading(true);

        try {

            // ------------------------------------------------
            // A. OBTENER NEGOCIO DEL USUARIO
            // ------------------------------------------------

            const { data: negociosData, error: negocioError } =
                await supabase
                    .from('negocios')
                    .select('*')
                    .eq('propietario_id', session.user.id)
                    .limit(1)
                    .maybeSingle();

            if (negocioError) {
                throw negocioError;
            }

            if (!negociosData) {

                setNegocio(null);

                setMetricas({
                    ventasHoy: 0,
                    dineroCaja: 0,
                    totalPorCobrar: 0,
                    gananciaEstimada: null,
                });

                return;

            }

            setNegocio(negociosData);


            // ------------------------------------------------
            // B. DEFINIR FECHA ACTUAL
            // ------------------------------------------------

            const ahora = new Date();

            const inicioDia = new Date(ahora);
            inicioDia.setHours(0, 0, 0, 0);

            const finDia = new Date(ahora);
            finDia.setHours(24, 0, 0, 0);


            // ------------------------------------------------
            // C. CONSULTAR CLIENTES Y VENTAS
            // ------------------------------------------------

            const [clientesResult, ventasResult] = await Promise.all([

                supabase
                    .from('clientes')
                    .select('saldo_pendiente')
                    .eq('negocio_id', negociosData.id),

                supabase
                    .from('ventas')
                    .select('total, tipo_pago')
                    .eq('negocio_id', negociosData.id)
                    .gte('fecha', inicioDia.toISOString())
                    .lt('fecha', finDia.toISOString()),

            ]);

            if (clientesResult.error) {
                throw clientesResult.error;
            }

            if (ventasResult.error) {
                throw ventasResult.error;
            }


            // ------------------------------------------------
            // D. CALCULAR CARTERA
            // ------------------------------------------------

            const porCobrar = (clientesResult.data || []).reduce(
                (acumulador, cliente) => {

                    return acumulador +
                        Number(cliente.saldo_pendiente || 0);

                },
                0
            );


            // ------------------------------------------------
            // E. CALCULAR VENTAS DEL DÍA
            // ------------------------------------------------

            const ventas = ventasResult.data || [];

            const totalVentas = ventas.reduce(
                (acumulador, venta) => {

                    return acumulador + Number(venta.total || 0);

                },
                0
            );


            // ------------------------------------------------
            // F. CALCULAR VENTAS DE CONTADO
            // ------------------------------------------------

            const totalContado = ventas
                .filter(venta => venta.tipo_pago === 'contado')
                .reduce((acumulador, venta) => {

                    return acumulador + Number(venta.total || 0);

                }, 0);


            // ------------------------------------------------
            // G. ACTUALIZAR MÉTRICAS
            // ------------------------------------------------

            setMetricas({

                ventasHoy: totalVentas,

                dineroCaja: totalContado,

                totalPorCobrar: porCobrar,

                // Pendiente de implementar el cálculo de costos.
                gananciaEstimada: null,

            });

        } catch (error) {

            console.error(
                'Error al cargar el dashboard:',
                error.message
            );

            Alert.alert(
                'Error',
                'No fue posible cargar la información del negocio.'
            );

        } finally {

            setLoading(false);

        }

    };


    // ========================================================
    // 5. CERRAR SESIÓN
    // ========================================================

    const handleLogout = async () => {

        const { error } = await supabase.auth.signOut();

        if (error) {

            Alert.alert(
                'Error',
                'No se pudo cerrar la sesión.'
            );

        }

    };


    // ========================================================
    // 6. PANTALLA DE CARGA
    // ========================================================

    if (loading) {

        return (

            <SafeAreaView style={styles.loadingContainer}>

                <StatusBar barStyle="light-content" />

                <Text style={styles.logo}>
                    GASIM 360
                </Text>

                <ActivityIndicator
                    size="large"
                    color="#38BDF8"
                />

                <Text style={styles.loadingText}>
                    Cargando información...
                </Text>

            </SafeAreaView>

        );

    }


    // ========================================================
    // 7. INTERFAZ PRINCIPAL
    // ========================================================

    return (

        <SafeAreaView style={styles.container}>

            <StatusBar
                backgroundColor="#0F172A"
                barStyle="light-content"
            />


            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >

                {/* ENCABEZADO */}

                <View style={styles.header}>

                    <View>

                        <Text style={styles.headerLabel}>
                            GASIM 360
                        </Text>

                        <Text style={styles.businessName}>
                            {negocio?.nombre || 'Mi negocio'}
                        </Text>

                    </View>


                    <TouchableOpacity
                        style={styles.logoutBadge}
                        onPress={handleLogout}
                    >

                        <Text style={styles.logoutText}>
                            Salir
                        </Text>

                    </TouchableOpacity>

                </View>


                {/* BIENVENIDA */}

                <Text style={styles.welcome}>
                    Panel principal
                </Text>

                <Text style={styles.description}>
                    Resumen general de tu negocio.
                </Text>


                {/* MÉTRICAS FINANCIERAS */}

                <Text style={styles.sectionTitle}>
                    Resumen financiero
                </Text>


                <View style={styles.metricsGrid}>

                    {/* VENTAS DEL DÍA */}

                    <View style={[
                        styles.metricCard,
                        { borderLeftColor: '#38BDF8' }
                    ]}>

                        <Text style={styles.metricLabel}>
                            Ventas de hoy
                        </Text>

                        <Text style={styles.metricValue}>
                            {formatoMoneda(metricas.ventasHoy)}
                        </Text>

                    </View>


                    {/* CAJA */}

                    <View style={[
                        styles.metricCard,
                        { borderLeftColor: '#22C55E' }
                    ]}>

                        <Text style={styles.metricLabel}>
                            Ventas de contado
                        </Text>

                        <Text style={styles.metricValue}>
                            {formatoMoneda(metricas.dineroCaja)}
                        </Text>

                    </View>


                    {/* CARTERA */}

                    <View style={[
                        styles.metricCard,
                        { borderLeftColor: '#F59E0B' }
                    ]}>

                        <Text style={styles.metricLabel}>
                            Total por cobrar
                        </Text>

                        <Text style={styles.metricValue}>
                            {formatoMoneda(metricas.totalPorCobrar)}
                        </Text>

                    </View>


                    {/* GANANCIAS */}

                    <View style={[
                        styles.metricCard,
                        { borderLeftColor: '#A78BFA' }
                    ]}>

                        <Text style={styles.metricLabel}>
                            Ganancia estimada
                        </Text>

                        <Text style={styles.metricValue}>
                            {metricas.gananciaEstimada === null
                                ? 'Pendiente'
                                : formatoMoneda(metricas.gananciaEstimada)}
                        </Text>

                    </View>

                </View>


                {/* MÓDULOS DEL SISTEMA */}

                <Text style={styles.sectionTitle}>
                    Módulos de gestión
                </Text>


                <View style={styles.modulesGrid}>

                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#0369A1' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            🛒
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Ventas
                        </Text>

                    </View>


                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#047857' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            📦
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Inventario
                        </Text>

                    </View>


                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#7C3AED' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            👥
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Clientes
                        </Text>

                    </View>


                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#B45309' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            💰
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Cartera
                        </Text>

                    </View>


                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#334155' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            📊
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Reportes
                        </Text>

                    </View>


                    <View style={[
                        styles.moduleCard,
                        { backgroundColor: '#475569' }
                    ]}>

                        <Text style={styles.moduleIcon}>
                            ⚙️
                        </Text>

                        <Text style={styles.moduleTitle}>
                            Configuración
                        </Text>

                    </View>

                </View>


                {/* PIE DE PÁGINA */}

                <Text style={styles.footer}>
                    GASIM 360 · Gestión empresarial
                </Text>

            </ScrollView>

        </SafeAreaView>

    );

}


// ============================================================
// 8. ESTILOS
// ============================================================

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },

    loadingContainer: {
        flex: 1,
        backgroundColor: '#0F172A',
        justifyContent: 'center',
        alignItems: 'center',
    },

    loadingText: {
        color: '#94A3B8',
        marginTop: 16,
        fontSize: 14,
    },

    scrollContent: {
        paddingBottom: 30,
    },


    // ENCABEZADO

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',

        paddingHorizontal: 20,
        paddingVertical: 16,

        backgroundColor: '#1E293B',

        borderBottomWidth: 1,
        borderBottomColor: '#334155',
    },

    headerLabel: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: 'bold',
        letterSpacing: 1,
    },

    businessName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#38BDF8',
        marginTop: 3,
    },

    logoutBadge: {
        backgroundColor: '#334155',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 6,
    },

    logoutText: {
        color: '#EF4444',
        fontSize: 12,
        fontWeight: 'bold',
    },


    // BIENVENIDA

    welcome: {
        fontSize: 23,
        fontWeight: 'bold',
        color: '#F1F5F9',
        marginHorizontal: 20,
        marginTop: 24,
    },

    description: {
        fontSize: 13,
        color: '#94A3B8',
        marginHorizontal: 20,
        marginTop: 5,
        marginBottom: 20,
    },


    // TÍTULOS

    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F1F5F9',
        marginHorizontal: 20,
        marginBottom: 12,
        marginTop: 8,
    },


    // MÉTRICAS

    metricsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
    },

    metricCard: {
        width: '48%',
        backgroundColor: '#1E293B',
        borderRadius: 12,
        padding: 14,
        marginBottom: 12,
        borderLeftWidth: 4,
    },

    metricLabel: {
        fontSize: 12,
        color: '#94A3B8',
        marginBottom: 8,
    },

    metricValue: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },


    // MÓDULOS

    modulesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
    },

    moduleCard: {
        width: '48%',
        borderRadius: 14,
        paddingVertical: 24,
        paddingHorizontal: 12,
        alignItems: 'center',
        marginBottom: 14,

        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 3,
    },

    moduleIcon: {
        fontSize: 32,
        marginBottom: 8,
    },

    moduleTitle: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },


    // PIE DE PÁGINA

    footer: {
        color: '#64748B',
        fontSize: 11,
        textAlign: 'center',
        marginTop: 12,
    },

});
