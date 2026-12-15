import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function ProductosScreen({ negocioId, onVolver }) {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [productoId, setProductoId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [precioCosto, setPrecioCosto] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [stockActual, setStockActual] = useState('');

  useEffect(() => {
    cargarProductos();
  }, [negocioId]);

  const cargarProductos = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .eq('negocio_id', negocioId)
      .order('nombre', { ascending: true });

    if (error) {
      Alert.alert('Error', 'No se pudieron cargar los productos: ' + error.message);
    } else {
      setProductos(data || []);
    }
    setLoading(false);
  };

  const abrirModal = (producto = null) => {
    if (producto) {
      setProductoId(producto.id);
      setNombre(producto.nombre || '');
      setCodigoBarras(producto.codigo_barras || '');
      setPrecioCosto(String(producto.precio_costo || 0));
      setPrecioVenta(String(producto.precio_venta || 0));
      setStockActual(String(producto.stock_actual || 0));
    } else {
      setProductoId(null);
      setNombre('');
      setCodigoBarras('');
      setPrecioCosto('');
      setPrecioVenta('');
      setStockActual('0');
    }
    setModalVisible(true);
  };

  const handleGuardar = async () => {
    if (!nombre.trim() || !precioVenta) {
      Alert.alert('Error', 'El nombre y el precio de venta son obligatorios.');
      return;
    }

    setGuardando(true);
    const datosProducto = {
      negocio_id: negocioId,
      nombre: nombre.trim(),
      codigo_barras: codigoBarras.trim() || null,
      precio_costo: parseFloat(precioCosto) || 0,
      precio_venta: parseFloat(precioVenta) || 0,
      stock_actual: parseInt(stockActual, 10) || 0,
      stock_minimo: 5,
    };

    let error = null;

    if (productoId) {
      const { error: err } = await supabase
        .from('productos')
        .update(datosProducto)
        .eq('id', productoId);
      error = err;
    } else {
      const { error: err } = await supabase
        .from('productos')
        .insert([datosProducto]);
      error = err;
    }

    setGuardando(false);

    if (error) {
      Alert.alert('Error al guardar', error.message);
    } else {
      setModalVisible(false);
      cargarProductos();
    }
  };

  const handleEliminar = (id, nombreProducto) => {
    Alert.alert(
      'Eliminar Producto',
      `¿Estás seguro de eliminar "${nombreProducto}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('productos')
              .delete()
              .eq('id', id);

            if (error) {
              Alert.alert('Error', error.message);
            } else {
              cargarProductos();
            }
          },
        },
      ]
    );
  };

  const productosFiltrados = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.codigo_barras && p.codigo_barras.includes(busqueda))
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />

      {/* ENCABEZADO */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onVolver}>
          <Text style={styles.backButtonText}>← Inicio</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Inventario de Productos</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => abrirModal()}>
          <Text style={styles.addButtonText}>+ Nuevo</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Buscar por nombre o código..."
          placeholderTextColor="#64748B"
          value={busqueda}
          onChangeText={setBusqueda}
        />

        {loading ? (
          <ActivityIndicator size="large" color="#0284C7" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={productosFiltrados}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingBottom: 30 }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No hay productos registrados.</Text>
            }
            renderItem={({ item }) => {
              const esStockBajo = item.stock_actual <= (item.stock_minimo || 5);
              return (
                <View style={styles.productCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.productName}>{item.nombre}</Text>
                    {item.codigo_barras ? (
                      <Text style={styles.productCode}>SKU/Cód: {item.codigo_barras}</Text>
                    ) : null}
                    
                    <View style={styles.priceRow}>
                      <Text style={styles.priceVenta}>
                        Venta: ${Number(item.precio_venta).toLocaleString('es-CO')}
                      </Text>
                      <Text style={styles.priceCosto}>
                        Costo: ${Number(item.precio_costo).toLocaleString('es-CO')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.stockBadgeContainer}>
                    <View
                      style={[
                        styles.stockBadge,
                        { backgroundColor: esStockBajo ? '#EF4444' : '#10B981' },
                      ]}
                    >
                      <Text style={styles.stockText}>{item.stock_actual} unid.</Text>
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.actionIcon}
                        onPress={() => abrirModal(item)}
                      >
                        <Text style={{ fontSize: 16 }}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionIcon}
                        onPress={() => handleEliminar(item.id, item.nombre)}
                      >
                        <Text style={{ fontSize: 16 }}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>

      {/* MODAL CREAR / EDITAR PRODUCTO */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {productoId ? 'Editar Producto' : 'Nuevo Producto'}
            </Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nombre del Producto *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Gaseosa 1.5L"
                placeholderTextColor="#64748B"
                value={nombre}
                onChangeText={setNombre}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Código de Barras / SKU (Opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="770123456789"
                placeholderTextColor="#64748B"
                value={codigoBarras}
                onChangeText={setCodigoBarras}
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.fieldGroup, { flex: 1, marginRight: 6 }]}>
                <Text style={styles.label}>Precio Costo ($)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="3000"
                  placeholderTextColor="#64748B"
                  keyboardType="numeric"
                  value={precioCosto}
                  onChangeText={setPrecioCosto}
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1, marginLeft: 6 }]}>
                <Text style={styles.label}>Precio Venta ($) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="4500"
                  placeholderTextColor="#64748B"
                  keyboardType="numeric"
                  value={precioVenta}
                  onChangeText={setPrecioVenta}
                />
              </View>
            </View>

            {/* SECCIÓN DE INVENTARIO */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Stock a Guardar (Unidades)</Text>
              <TextInput
                style={styles.inputHighlight}
                placeholder="0"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                value={stockActual}
                onChangeText={setStockActual}
              />
              <Text style={styles.helpText}>Ingresa la cantidad física disponible en tu local.</Text>
            </View>

            {/* INFORMACIÓN FIJA DE INVENTARIO */}
            <View style={styles.infoRow}>
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>Stock Inicial</Text>
                <Text style={styles.infoValue}>0 unid.</Text>
                <Text style={styles.infoSub}>Registro inicial</Text>
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>Alerta Mínimo</Text>
                <Text style={styles.infoValue}>5 unid.</Text>
                <Text style={styles.infoSub}>Aviso en rojo</Text>
              </View>
            </View>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleGuardar}
                disabled={guardando}
              >
                {guardando ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#334155',
    borderRadius: 6,
  },
  backButtonText: {
    color: '#38BDF8',
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  body: {
    flex: 1,
    padding: 16,
  },
  searchInput: {
    backgroundColor: '#1E293B',
    color: '#FFF',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 15,
  },
  productCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productName: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  productCode: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    marginTop: 6,
    gap: 12,
  },
  priceVenta: {
    color: '#38BDF8',
    fontWeight: 'bold',
    fontSize: 14,
  },
  priceCosto: {
    color: '#94A3B8',
    fontSize: 13,
  },
  stockBadgeContainer: {
    alignItems: 'flex-end',
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
  },
  stockText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIcon: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    color: '#38BDF8',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    color: '#CBD5E1',
    fontSize: 13,
    marginBottom: 4,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#334155',
    color: '#FFF',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  inputHighlight: {
    backgroundColor: '#0F172A',
    color: '#38BDF8',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: 'bold',
    borderWidth: 1,
    borderColor: '#0284C7',
  },
  helpText: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 4,
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  infoBox: {
    flex: 1,
    backgroundColor: '#334155',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  infoTitle: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  infoValue: {
    color: '#F1F5F9',
    fontSize: 14,
    fontWeight: 'bold',
    marginVertical: 2,
  },
  infoSub: {
    color: '#64748B',
    fontSize: 10,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#475569',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
});