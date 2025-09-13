import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

const translations: Translations = {
  en: {
    // Header
    'header.notifications': 'Notifications',
    'header.markAllRead': 'Mark all as read',
    'header.noNotifications': 'No notifications',
    'header.settings': 'Settings',
    'header.profile': 'Profile',
    'header.insights': 'Insights',
    'header.logout': 'Logout',
    
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.upload': 'Upload',
    'nav.history': 'History',
    'nav.submissions': 'Submissions',
    'nav.users': 'Users',
    'nav.analytics': 'Analytics',
    'nav.admin': 'Admin',
    
    // Dashboard
    'dashboard.welcome': 'Welcome back',
    'dashboard.totalSubmissions': 'Total Submissions',
    'dashboard.completedAnalyses': 'Completed Analyses',
    'dashboard.pendingReviews': 'Pending Reviews',
    'dashboard.lastUpload': 'Last Upload',
    'dashboard.recentSubmissions': 'Recent Submissions',
    'dashboard.viewAll': 'View All',
    'dashboard.uploadImages': 'Upload Images',
    'dashboard.profileSettings': 'Profile Settings',
    'dashboard.downloadReport': 'Download Report',
    'dashboard.viewDetails': 'View Details',
    
    // Admin Dashboard
    'admin.dashboard.title': 'Admin Dashboard',
    'admin.dashboard.welcome': 'Welcome back, {{name}}! Here\'s what\'s happening today.',
    'admin.tabs.overview': 'Overview',
    'admin.tabs.submissions': 'Submissions',
    'admin.tabs.users': 'Users',
    'admin.tabs.analytics': 'Analytics',
    'admin.stats.totalSubmissions': 'Total Submissions',
    'admin.stats.pendingReviews': 'Pending Reviews',
    'admin.stats.completedAnalyses': 'Completed Analyses',
    'admin.stats.totalUsers': 'Total Users',
    'admin.stats.todaySubmissions': 'Today\'s Submissions',
    'admin.stats.avgProcessingTime': 'Avg Processing Time',
    
    // Upload
    'upload.title': 'Upload Dental Images',
    'upload.subtitle': 'Upload your dental images for AI-powered analysis',
    'upload.patientInfo': 'Patient Information',
    'upload.name': 'Full Name',
    'upload.age': 'Age',
    'upload.gender': 'Gender',
    'upload.male': 'Male',
    'upload.female': 'Female',
    'upload.other': 'Other',
    'upload.medicalHistory': 'Medical History',
    'upload.medicalHistoryPlaceholder': 'Any relevant medical history, allergies, or current medications...',
    'upload.imageUpload': 'Image Upload',
    'upload.dragDrop': 'Drag and drop your dental images here, or click to browse',
    'upload.supportedFormats': 'Supported formats: JPG, PNG, DICOM (.dcm)',
    'upload.maxSize': 'Maximum file size: 50MB per file, up to 10 files',
    'upload.submit': 'Submit for Analysis',
    'upload.uploading': 'Uploading...',
    'upload.success': 'Upload successful! Your images have been submitted for analysis.',
    'upload.error': 'Upload failed. Please try again.',
    
    // History
    'history.title': 'Submission History',
    'history.subtitle': 'View and manage all your dental image submissions',
    'history.allSubmissions': 'All Submissions',
    'history.pending': 'Pending',
    'history.underReview': 'Under Review',
    'history.completed': 'Completed',
    'history.sortByDate': 'Sort by Date',
    'history.sortByStatus': 'Sort by Status',
    'history.total': 'Total',
    'history.noSubmissions': 'No submissions found',
    'history.noSubmissionsDesc': 'You haven\'t submitted any dental images yet.',
    'history.uploadFirst': 'Upload Your First Images',
    'history.images': 'Images',
    'history.files': 'files',
    'history.years': 'years',
    'history.analysisResult': 'Analysis Result',
    'history.diagnosis': 'Diagnosis',
    'history.confidence': 'Confidence',
    'history.close': 'Close',
    
    // Status
    'status.pending': 'Pending',
    'status.underReview': 'Under Review',
    'status.completed': 'Completed',
    'status.uploaded': 'Uploaded',
    'status.reportReady': 'Report Ready',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.confirm': 'Confirm',
    'common.yes': 'Yes',
    'common.no': 'No'
  },
  es: {
    // Header
    'header.notifications': 'Notificaciones',
    'header.markAllRead': 'Marcar todo como leído',
    'header.noNotifications': 'Sin notificaciones',
    'header.settings': 'Configuración',
    'header.profile': 'Perfil',
    'header.insights': 'Perspectivas',
    'header.logout': 'Cerrar sesión',
    
    // Navigation
    'nav.dashboard': 'Panel',
    'nav.upload': 'Subir',
    'nav.history': 'Historial',
    'nav.submissions': 'Envíos',
    'nav.users': 'Usuarios',
    'nav.analytics': 'Análisis',
    'nav.admin': 'Administrador',
    
    // Dashboard
    'dashboard.welcome': 'Bienvenido de nuevo',
    'dashboard.totalSubmissions': 'Total de Envíos',
    'dashboard.completedAnalyses': 'Análisis Completados',
    'dashboard.pendingReviews': 'Revisiones Pendientes',
    'dashboard.lastUpload': 'Última Subida',
    'dashboard.recentSubmissions': 'Envíos Recientes',
    'dashboard.viewAll': 'Ver Todo',
    'dashboard.uploadImages': 'Subir Imágenes',
    'dashboard.profileSettings': 'Configuración del Perfil',
    'dashboard.downloadReport': 'Descargar Informe',
    'dashboard.viewDetails': 'Ver Detalles',
    
    // Admin Dashboard
    'admin.dashboard.title': 'Panel de Administración',
    'admin.dashboard.welcome': '¡Bienvenido de nuevo, {{name}}! Esto es lo que está pasando hoy.',
    'admin.tabs.overview': 'Resumen',
    'admin.tabs.submissions': 'Envíos',
    'admin.tabs.users': 'Usuarios',
    'admin.tabs.analytics': 'Analíticas',
    'admin.stats.totalSubmissions': 'Total de Envíos',
    'admin.stats.pendingReviews': 'Revisiones Pendientes',
    'admin.stats.completedAnalyses': 'Análisis Completados',
    'admin.stats.totalUsers': 'Total de Usuarios',
    'admin.stats.todaySubmissions': 'Envíos de Hoy',
    'admin.stats.avgProcessingTime': 'Tiempo Promedio de Procesamiento',
    
    // Upload
    'upload.title': 'Subir Imágenes Dentales',
    'upload.subtitle': 'Sube tus imágenes dentales para análisis con IA',
    'upload.patientInfo': 'Información del Paciente',
    'upload.name': 'Nombre Completo',
    'upload.age': 'Edad',
    'upload.gender': 'Género',
    'upload.male': 'Masculino',
    'upload.female': 'Femenino',
    'upload.other': 'Otro',
    'upload.medicalHistory': 'Historia Médica',
    'upload.medicalHistoryPlaceholder': 'Cualquier historia médica relevante, alergias o medicamentos actuales...',
    'upload.imageUpload': 'Subida de Imágenes',
    'upload.dragDrop': 'Arrastra y suelta tus imágenes dentales aquí, o haz clic para navegar',
    'upload.supportedFormats': 'Formatos soportados: JPG, PNG, DICOM (.dcm)',
    'upload.maxSize': 'Tamaño máximo de archivo: 50MB por archivo, hasta 10 archivos',
    'upload.submit': 'Enviar para Análisis',
    'upload.uploading': 'Subiendo...',
    'upload.success': '¡Subida exitosa! Tus imágenes han sido enviadas para análisis.',
    'upload.error': 'Error en la subida. Por favor, inténtalo de nuevo.',
    
    // History
    'history.title': 'Historial de Envíos',
    'history.subtitle': 'Ve y gestiona todos tus envíos de imágenes dentales',
    'history.allSubmissions': 'Todos los Envíos',
    'history.pending': 'Pendiente',
    'history.underReview': 'En Revisión',
    'history.completed': 'Completado',
    'history.sortByDate': 'Ordenar por Fecha',
    'history.sortByStatus': 'Ordenar por Estado',
    'history.total': 'Total',
    'history.noSubmissions': 'No se encontraron envíos',
    'history.noSubmissionsDesc': 'Aún no has enviado ninguna imagen dental.',
    'history.uploadFirst': 'Sube Tus Primeras Imágenes',
    'history.images': 'Imágenes',
    'history.files': 'archivos',
    'history.years': 'años',
    'history.analysisResult': 'Resultado del Análisis',
    'history.diagnosis': 'Diagnóstico',
    'history.confidence': 'Confianza',
    'history.close': 'Cerrar',
    
    // Status
    'status.pending': 'Pendiente',
    'status.underReview': 'En Revisión',
    'status.completed': 'Completado',
    'status.uploaded': 'Subido',
    'status.reportReady': 'Informe Listo',
    
    // Common
    'common.loading': 'Cargando...',
    'common.error': 'Error',
    'common.success': 'Éxito',
    'common.cancel': 'Cancelar',
    'common.save': 'Guardar',
    'common.edit': 'Editar',
    'common.delete': 'Eliminar',
    'common.confirm': 'Confirmar',
    'common.yes': 'Sí',
    'common.no': 'No'
  }
};

interface LanguageContextType {
  language: string;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('language');
    return saved || 'en';
  });

  const changeLanguage = (lang: string) => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  };

  const t = (key: string): string => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageContext;