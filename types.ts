export interface Participant {
  id: string;
  nombre: string;
  foto_url?: string; // Optional, defaulting to a placeholder if not provided
}

export interface Match {
  dador_id: string;
  dador_nombre: string;
  receptor_id: string;
  receptor_nombre: string;
  receptor_foto_url: string;
  token: string;
  link_revelacion: string;
}

export interface RevealData {
  status: 'ok' | 'error';
  dador_nombre?: string;
  nombre_receptor?: string;
  foto_receptor_url?: string;
  mensaje?: string;
}

// Internal structure for the encrypted token payload
export interface TokenPayload {
  d: string; // dador name
  r: string; // receptor name
  rf: string; // receptor photo url
  s: string; // salt/signature to prevent trivial editing
}