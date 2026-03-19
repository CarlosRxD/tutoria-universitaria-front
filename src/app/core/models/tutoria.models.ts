// ============================================================
// MODELOS
// ============================================================
export interface Alumno {
  id: number;
  nombreCompleto: string;
  correo: string | null;
  matriculaActiva: string | null;
  carreraActual: string | null;
  semestreActual: number | null;
}

export interface Docente {
  id: number;
  nombreCompleto: string;
  correo: string;
  estado: string;                 // 'ACTIVO' | 'SABATICO' | 'INHABIL' | 'BAJA'
  carreraPrincipal: string | null;
  maxTutorados: number;
  tutoradosActuales: number | null;
}

export interface Asignacion {
  id: number;
  periodo: string;
  alumnoId: number;
  nombreAlumno: string;
  matriculaAlumno: string | null;
  docenteId: number;
  nombreDocente: string;
  fechaAsignacion: string;
  tipo: string;     // TipoAsignacion
  estado: string;   // EstadoAsignacion
}

export interface SolicitudTutorRequest {
  alumnoId: number;
  docenteId: number;
  periodo: string;
}

// ============================================================
// ENUMS
// ============================================================
export enum EstadoDocente {
  ACTIVO   = 'ACTIVO',
  SABATICO = 'SABATICO',
  INHABIL  = 'INHABIL',
  BAJA     = 'BAJA'
}

export enum EstadoAsignacion {
  SOLICITADO = 'SOLICITADO',
  ASIGNADO   = 'ASIGNADO',
  CONFIRMADO = 'CONFIRMADO'
}

export enum TipoAsignacion {
  ELECCION_ALUMNO    = 'ELECCION_ALUMNO',
  CONTINUIDAD        = 'CONTINUIDAD',
  ALEATORIO_CARRERA  = 'ALEATORIO_CARRERA',
  ALEATORIO_AFIN     = 'ALEATORIO_AFIN',
  ALEATORIO_GLOBAL   = 'ALEATORIO_GLOBAL'
}
