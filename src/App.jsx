import React, { useState, useEffect } from 'react';
import './index.css';

const OPERARIOS = [
  'Facundo Valenti',
  'Turrin Axel',
  'Alba Gerardo',
  'Poma',
  'Facundo',
  'Santiago Rosales',
  'Beltran German'
];

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [pallets, setPallets] = useState([]);
  const [tab, setTab] = useState('abiertos');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ numero: '', codigo: '', lugar: '' });

  // Cargar datos del día
  useEffect(() => {
    const usuarioGuardado = localStorage.getItem('usuario');
    if (usuarioGuardado) {
      setUsuario(usuarioGuardado);
      cargarPallets(usuarioGuardado);
    }
  }, []);

  // No limpiamos automáticamente - los pallets quedan históricos
  useEffect(() => {
    const hoy = new Date().toDateString();
    localStorage.setItem('ultimo_dia', hoy);
  }, [usuario]);

  const cargarPallets = (user) => {
    const key = `pallets_${user}`;
    const datos = localStorage.getItem(key);
    if (datos) {
      setPallets(JSON.parse(datos));
    }
  };

  const guardarPallets = (nuevosPallets) => {
    const key = `pallets_${usuario}`;
    localStorage.setItem(key, JSON.stringify(nuevosPallets));
    setPallets(nuevosPallets);
  };

  const handleLogin = (operario) => {
    setUsuario(operario);
    localStorage.setItem('usuario', operario);
    cargarPallets(operario);
  };

  const handleLogout = () => {
    if (window.confirm('¿Seguro que querés cerrar sesión?')) {
      setUsuario(null);
      localStorage.removeItem('usuario');
      setPallets([]);
    }
  };

  const handleAgregarPallet = (e) => {
    e.preventDefault();
    
    const nuevoPallet = {
      id: Date.now(),
      numero: formData.numero,
      codigo: formData.codigo,
      lugar: formData.lugar,
      operario: usuario,
      fechaAbierto: new Date().toISOString(),
      estado: 'abierto'
    };

    guardarPallets([...pallets, nuevoPallet]);
    setFormData({ numero: '', codigo: '', lugar: '' });
    setShowModal(false);
  };

  const handleTerminar = (id) => {
    const actualizados = pallets.map(p => 
      p.id === id 
        ? { ...p, estado: 'terminado', fechaTerminado: new Date().toISOString() }
        : p
    );
    guardarPallets(actualizados);
  };

  const handleEliminar = (id) => {
    if (window.confirm('¿Seguro que querés eliminar este pallet?')) {
      guardarPallets(pallets.filter(p => p.id !== id));
    }
  };

  const exportarCSV = () => {
    const hoy = new Date().toLocaleDateString('es-AR');
    let csv = 'Nº,Código,Lugar,Operario,Fecha Abierto,Estado,Fecha Terminado\n';
    
    pallets.forEach(p => {
      const fechaAbierto = new Date(p.fechaAbierto).toLocaleString('es-AR');
      const fechaTerminado = p.fechaTerminado ? new Date(p.fechaTerminado).toLocaleString('es-AR') : '';
      csv += `${p.numero},${p.codigo},${p.lugar},${p.operario},${fechaAbierto},${p.estado},${fechaTerminado}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `desarme_pallets_${usuario.replace(/\s/g, '_')}_${hoy.replace(/\//g, '-')}.csv`;
    a.click();
  };

  const palletsAbiertos = pallets.filter(p => p.estado === 'abierto');
  const palletsTerminados = pallets.filter(p => p.estado === 'terminado');
  
  // Agrupar pallets por día
  const agruparPorDia = (palletsList) => {
    const grupos = {};
    palletsList.forEach(pallet => {
      const fecha = new Date(pallet.fechaAbierto);
      const dia = fecha.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
      const diaKey = fecha.toDateString();
      
      if (!grupos[diaKey]) {
        grupos[diaKey] = {
          dia: dia.charAt(0).toUpperCase() + dia.slice(1),
          pallets: [],
          esHoy: diaKey === new Date().toDateString()
        };
      }
      grupos[diaKey].pallets.push(pallet);
    });
    
    // Ordenar por fecha (más reciente primero)
    return Object.entries(grupos)
      .sort((a, b) => new Date(b[0]) - new Date(a[0]))
      .map(([key, value]) => value);
  };

  const gruposAbiertos = agruparPorDia(palletsAbiertos);
  const gruposTerminados = agruparPorDia(palletsTerminados);

  // Pantalla de login
  if (!usuario) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div>
      {/* Header */}
      <div className="header">
        <div className="header-content">
          <div>
            <h1>🏭 Desarme Pallets</h1>
            <div style={{ fontSize: '11px', opacity: 0.9, marginTop: '4px' }}>
              HORES Cartotecnica
            </div>
          </div>
          <div className="header-info">
            <div style={{ fontWeight: 600 }}>{usuario}</div>
            <div>{new Date().toLocaleDateString('es-AR')}</div>
            <button onClick={handleLogout} className="btn-logout">
              Salir
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        {/* Stats */}
        <div className="stats">
          <div className="stat-card abiertos">
            <div className="stat-number">{palletsAbiertos.length}</div>
            <div className="stat-label">Abiertos</div>
          </div>
          <div className="stat-card terminados">
            <div className="stat-number">{palletsTerminados.length}</div>
            <div className="stat-label">Terminados</div>
          </div>
        </div>

        {/* Botón exportar */}
        {pallets.length > 0 && (
          <button onClick={exportarCSV} className="btn-export">
            📥 Exportar a CSV ({pallets.length} pallets)
          </button>
        )}

        {/* Tabs */}
        <div className="tabs">
          <button 
            className={`tab ${tab === 'abiertos' ? 'active' : ''}`}
            onClick={() => setTab('abiertos')}
          >
            Abiertos ({palletsAbiertos.length})
          </button>
          <button 
            className={`tab ${tab === 'terminados' ? 'active' : ''}`}
            onClick={() => setTab('terminados')}
          >
            Terminados ({palletsTerminados.length})
          </button>
        </div>

        {/* Lista de pallets agrupados por día */}
        {tab === 'abiertos' ? (
          gruposAbiertos.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <div className="empty-state-text">No hay pallets abiertos</div>
            </div>
          ) : (
            gruposAbiertos.map((grupo, idx) => (
              <div key={idx}>
                <div className={`dia-header ${grupo.esHoy ? 'hoy' : 'pasado'}`}>
                  <span className="dia-nombre">{grupo.dia}</span>
                  <span className="dia-count">{grupo.pallets.length} pallet{grupo.pallets.length !== 1 ? 's' : ''}</span>
                </div>
                {grupo.pallets.map(pallet => (
                  <PalletCard 
                    key={pallet.id} 
                    pallet={pallet}
                    esHoy={grupo.esHoy}
                    onTerminar={handleTerminar}
                    onEliminar={handleEliminar}
                  />
                ))}
              </div>
            ))
          )
        ) : (
          gruposTerminados.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <div className="empty-state-text">No hay pallets terminados</div>
            </div>
          ) : (
            gruposTerminados.map((grupo, idx) => (
              <div key={idx}>
                <div className={`dia-header ${grupo.esHoy ? 'hoy' : 'pasado'}`}>
                  <span className="dia-nombre">{grupo.dia}</span>
                  <span className="dia-count">{grupo.pallets.length} pallet{grupo.pallets.length !== 1 ? 's' : ''}</span>
                </div>
                {grupo.pallets.map(pallet => (
                  <PalletCard 
                    key={pallet.id} 
                    pallet={pallet}
                    esHoy={grupo.esHoy}
                    onTerminar={handleTerminar}
                    onEliminar={handleEliminar}
                  />
                ))}
              </div>
            ))
          )
        )}
      </div>

      {/* FAB */}
      <button className="fab" onClick={() => setShowModal(true)}>
        +
      </button>

      {/* Modal formulario */}
      {showModal && (
        <FormModal
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleAgregarPallet}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [seleccionado, setSeleccionado] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (seleccionado) {
      onLogin(seleccionado);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <h2>🏭 Desarme Pallets</h2>
        <p style={{ textAlign: 'center', color: '#757575', marginBottom: '24px', fontSize: '14px' }}>
          HORES Cartotecnica
        </p>
        <form onSubmit={handleSubmit}>
          <select 
            value={seleccionado} 
            onChange={(e) => setSeleccionado(e.target.value)}
            required
          >
            <option value="">Seleccioná tu nombre...</option>
            {OPERARIOS.map(op => (
              <option key={op} value={op}>{op}</option>
            ))}
          </select>
          <button type="submit" className="btn-login">
            Ingresar
          </button>
        </form>
      </div>
    </div>
  );
}

function PalletCard({ pallet, onTerminar, onEliminar }) {
  const calcularTiempo = (fecha) => {
    const ahora = new Date();
    const inicio = new Date(fecha);
    const diffMs = ahora - inicio;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMin / 60);
    
    if (diffHoras > 0) {
      return `${diffHoras}h ${diffMin % 60}m`;
    }
    return `${diffMin}m`;
  };

  return (
    <div className={`pallet-card ${pallet.estado === 'terminado' ? 'terminado' : ''}`}>
      <div className="pallet-header">
        <div>
          <h3 className="pallet-numero">#{pallet.numero}</h3>
          <p className="pallet-codigo">{pallet.codigo}</p>
        </div>
        <span className={`badge badge-${pallet.estado}`}>
          {pallet.estado === 'abierto' ? 'En proceso' : 'Terminado'}
        </span>
      </div>

      <div className="pallet-info">
        <div>📍 Lugar: {pallet.lugar}</div>
        <div>🕐 {calcularTiempo(pallet.fechaAbierto)} {pallet.estado === 'abierto' ? 'abierto' : ''}</div>
        {pallet.estado === 'terminado' && (
          <div>✓ Terminado: {new Date(pallet.fechaTerminado).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</div>
        )}
      </div>

      <div className="pallet-actions">
        {pallet.estado === 'abierto' && (
          <button onClick={() => onTerminar(pallet.id)} className="btn btn-terminar">
            ✓ Terminar
          </button>
        )}
        <button onClick={() => onEliminar(pallet.id)} className="btn btn-eliminar">
          🗑 Eliminar
        </button>
      </div>
    </div>
  );
}

function FormModal({ formData, setFormData, onSubmit, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Nuevo Pallet</h2>
          <button onClick={onClose} className="btn-close">×</button>
        </div>
        <div className="modal-body">
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label>Nº Pallet *</label>
              <input
                type="text"
                value={formData.numero}
                onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                placeholder="20158"
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label>Código de Producto *</label>
              <input
                type="text"
                value={formData.codigo}
                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                placeholder="BIZ180X45U800"
                required
              />
            </div>

            <div className="form-group">
              <label>Lugar *</label>
              <input
                type="text"
                value={formData.lugar}
                onChange={(e) => setFormData({ ...formData, lugar: e.target.value })}
                placeholder="154-16"
                required
              />
            </div>

            <div className="form-actions">
              <button type="button" onClick={onClose} className="btn btn-secondary">
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Registrar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
