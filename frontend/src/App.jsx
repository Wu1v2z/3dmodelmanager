import React, { useState, useEffect, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/files';
const MODELS_URL = 'http://localhost:5000/models';

// Компонент для завантаження та рендерингу 3D моделі
function Model({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={2} />;
}

export default function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  const fetchFiles = async () => {
    try {
      const res = await axios.get(API_URL);
      setFiles(res.data);
    } catch (error) {
      console.error("Помилка завантаження файлів", error);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    await axios.post(`${API_URL}/add`, formData);
    fetchFiles();
  };

  const handleCopy = async (name) => {
    await axios.post(`${API_URL}/copy/${name}`);
    fetchFiles();
  };

  const handleDelete = async (name) => {
    await axios.delete(`${API_URL}/${name}`);
    if (selectedFile === name) setSelectedFile(null);
    fetchFiles();
  };

  const handlePrint = async (name) => {
    const res = await axios.post(`${API_URL}/print/${name}`);
    alert(res.data.message);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif', margin: 0 }}>
      
      {/* Ліва панель: Файловий менеджер */}
      <div style={{ width: '35%', backgroundColor: '#f4f4f9', padding: '20px', overflowY: 'auto', borderRight: '2px solid #ddd' }}>
        <h2 style={{ color: '#333' }}>Файловий менеджер 3D</h2>
        
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Додати нову модель (.gltf або .glb):</label>
          <input type="file" onChange={handleUpload} accept=".glb,.gltf" />
        </div>

        <h3 style={{ color: '#555' }}>Каталог файлів:</h3>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {files.length === 0 && <p>Папка порожня.</p>}
          {files.map(file => (
            <li key={file} style={{ backgroundColor: '#fff', marginBottom: '10px', padding: '15px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <strong style={{ display: 'block', marginBottom: '10px', wordBreak: 'break-all' }}>{file}</strong>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button onClick={() => setSelectedFile(file)} style={btnStyle('#007bff')}>Перегляд</button>
                <button onClick={() => handleCopy(file)} style={btnStyle('#28a745')}>Копіювати</button>
                <button onClick={() => handleDelete(file)} style={btnStyle('#dc3545')}>Видалити</button>
                <button onClick={() => handlePrint(file)} style={btnStyle('#ffc107', '#000')}>Друк</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Права панель: 3D В'ювер */}
      <div style={{ width: '65%', backgroundColor: '#1e1e1e', position: 'relative' }}>
        {selectedFile ? (
          <>
            <div style={{ position: 'absolute', top: 10, left: 10, color: 'white', zIndex: 10, backgroundColor: 'rgba(0,0,0,0.5)', padding: '5px 10px', borderRadius: '5px' }}>
              Перегляд: {selectedFile}
            </div>
            <Canvas camera={{ position: [0, 2, 5] }}>
              <ambientLight intensity={0.6} />
              <directionalLight position={[10, 10, 10]} intensity={1.5} />
              <Suspense fallback={null}>
                <Model url={`${MODELS_URL}/${selectedFile}`} />
              </Suspense>
              <OrbitControls makeDefault />
            </Canvas>
          </>
        ) : (
          <div style={{ color: '#888', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', fontSize: '20px' }}>
            Виберіть 3D-модель з каталогу для перегляду
          </div>
        )}
      </div>
    </div>
  );
}

// Допоміжна функція для стилізації кнопок
const btnStyle = (bg, color = '#fff') => ({
  backgroundColor: bg,
  color: color,
  border: 'none',
  padding: '8px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontWeight: 'bold',
  fontSize: '12px'
});