import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
} from 'react-native';
import { supabase } from '../lib/supabase';
import ProductosScreen from './ProductosScreen';

export default function DashboardScreen({ session }) {
  const [negocio, setNegocio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vistaActual, setVistaActual] = useState('dashboard');
  
  const [metricas, setMetricas] = useState({
    ventasHoy: 0,
    dineroCaja: 0,
    totalPorCobrar: 0,
    gananciaEstimada: 0,
  });

  useEffect(() => {
    cargarDatosDashboard();
  }, []);

  const cargarDatosDashboard = async () => {
    setLoading(true);

    try {
      const { data: negociosData } = await supabase
        .from('negocios')
        .select('*')
        .eq('propietario_id', session.user.id)
        .limit(1)
        .maybeSingle();

      if (negociosData) {
        setNegocio(negociosData);

        const { data: clientesData } = await supabase
          .from('clientes')
          .select('saldo_pendiente')
          .eq('negocio_id', negociosData.id);

        const porCobrar = clientesData
          ? clientesData.reduce((acc, curr) => acc + Number(curr.saldo_pendiente || 0), 0)
          : 0;

        setMetricas((prev) => ({
          ...prev,
          totalPorCobrar: porCobrar,
        }));
      } else {
        const { data: nuevoNegocio } = await supabase
          .from('negocios')
          .insert([{ propietario_id: session.user.id, nombre: 'Mi Negocio Principal' }])
          .select()
          .single();
        if (nuevoNegocio) {
          setNegocio(nuevoNegocio);
        }
      }
    } catch (e) {
      console.log('Error cargando dashboard:', e);
    }

    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (vistaActual === 'productos' && negocio) {
    return (
      <ProductosScreen
        negocioId={negocio.id}
        onVolver={() => setVistaActual('dashboard')}
      />
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      
      {/* ENCABEZADO */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerLabel}>NEGOCIO ACTIVO</Text>
          <Text style={styles.businessName} numberOfLines={1}>
            {loading ? 'Cargando...' : negocio ? negocio.nombre : 'Mi Negocio'}
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBadge} onPress={handleLogout}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* CONTENIDO DESPLAZABLE A PANTALLA COMPLETA */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        <Text style={styles.sectionTitle}>Resumen General</Text>
        <View style={styles.metricsGrid}>
          <View style={[styles.metricCard, { borderLeftColor: '#10B981' }]}>
            <Text style={styles.metricLabel}>Ventas Registradas</Text>
            <Text style={styles.metricValue}>
              ${metricas.ventasHoy.toLocaleString('es-CO')}
            </Text>
          </View>

          <View style={[styles.metricCard, { borderLeftColor: '#3B82F6' }]}>
            <Text style={styles.metricLabel}>Dinero en Caja</Text>
            <Text style={styles.metricValue}>
              ${metricas.dineroCaja.toLocaleString('es-CO')}
            </Text>
          </View>

          <View style={[styles.metricCard, { borderLeftColor: '#F59E0B' }]}>
            <Text style={styles.metricLabel}>Total por Cobrar</Text>
            <Text style={styles.metricValue}>
              ${metricas.totalPorCobrar.toLocaleString('es-CO')}
            </Text>
          </View>

          <View style={[styles.metricCard, { borderLeftColor: '#8B5CF6' }]}>
            <Text style={styles.metricLabel}>Ganancia Estimada</Text>
            <Text style={styles.metricValue}>
              ${metricas.gananciaEstimada.toLocaleString('es-CO')}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Módulos Principales</Text>
        <View style={styles.modulesGrid}>
          <TouchableOpacity style={[styles.moduleCard, { backgroundColor: '#0284C7' }]}>
            <Text style={styles.moduleIcon}>🛒</Text>
            <Text style={styles.moduleTitle}>Ventas</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.moduleCard, { backgroundColor: '#0D9488' }]}>
            <Text style={styles.moduleIcon}>👥</Text>
            <Text style={styles.moduleTitle}>Clientes</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.moduleCard, { backgroundColor: '#D97706' }]}>
            <Text style={styles.moduleIcon}>💵</Text>
            <Text style={styles.moduleTitle}>Abonos y Pagos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.moduleCard, { backgroundColor: '#4F46E5' }]}
            onPress={() => setVistaActual('productos')}
          >
            <Text style={styles.moduleIcon}>📦</Text>
            <Text style={styles.moduleTitle}>Productos</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.moduleCard, { backgroundColor: '#9333EA' }]}>
            <Text style={styles.moduleIcon}>📊</Text>
            <Text style={styles.moduleTitle}>Reportes</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.moduleCard, { backgroundColor: '#475569' }]}>
            <Text style={styles.moduleIcon}>⚙️</Text>
            <Text style={styles.moduleTitle}>Ajustes</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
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
  },
  logoutBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120, // Espacio suficiente para deslizar por encima de la barra inferior de pestañas
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F1F5F9',
    marginBottom: 12,
    marginTop: 8,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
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
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  modulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  moduleCard: {
    width: '48%',
    borderRadius: 14,
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  moduleIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  moduleTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});