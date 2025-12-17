import { Participant, Match, TokenPayload, RevealData } from '../types';
import LZString from 'lz-string';

// Advanced compression to keep URLs manageable using LZ-based compression
// This replaces the previous Base64 approach which was too verbose for image data.
const encodeToken = (payload: Omit<TokenPayload, 's'>): string => {
  const json = JSON.stringify({ ...payload, s: 'navidad-secret-key' });
  // compressToEncodedURIComponent produces a URL-safe string significantly smaller than Base64
  return LZString.compressToEncodedURIComponent(json);
};

export const decodeToken = (token: string): RevealData => {
  try {
    const json = LZString.decompressFromEncodedURIComponent(token);
    
    if (!json) {
       throw new Error("Decompression failed");
    }

    const payload: TokenPayload = JSON.parse(json);
    
    if (payload.s !== 'navidad-secret-key') {
      throw new Error("Invalid signature");
    }

    return {
      status: 'ok',
      dador_nombre: payload.d,
      nombre_receptor: payload.r,
      foto_receptor_url: payload.rf
    };
  } catch (e) {
    return {
      status: 'error',
      mensaje: 'Enlace inválido o dañado.'
    };
  }
};

export const realizarSorteo = (participantes: Participant[]): Match[] => {
  if (participantes.length < 3) {
    throw new Error("Se necesitan al menos 3 participantes.");
  }

  // Fisher-Yates Shuffle
  let pool = [...participantes];
  let shuffled = [...participantes];
  
  // Derangement (shuffle until no one has themselves)
  let isValid = false;
  while (!isValid) {
    // Standard shuffle
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    // Check strict derangement
    isValid = true;
    for (let i = 0; i < pool.length; i++) {
      if (pool[i].id === shuffled[i].id) {
        isValid = false;
        break;
      }
    }
  }

  // Generate Matches
  const matches: Match[] = pool.map((giver, index) => {
    const receiver = shuffled[index];
    const token = encodeToken({
      d: giver.nombre,
      r: receiver.nombre,
      rf: receiver.foto_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(receiver.nombre)}&background=random&color=fff`
    });

    // In a real app with a router, this would be the current domain
    const baseUrl = window.location.origin + window.location.pathname;
    const link = `${baseUrl}#reveal=${token}`;

    return {
      dador_id: giver.id,
      dador_nombre: giver.nombre,
      receptor_id: receiver.id,
      receptor_nombre: receiver.nombre,
      receptor_foto_url: receiver.foto_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(receiver.nombre)}&background=random&color=fff`,
      token,
      link_revelacion: link
    };
  });

  return matches;
};