// constants.js

// Types de documents
export const DOCUMENT_TYPES = [
  { id: 'identite', label: 'Carte d\'identité ou passeport', required: true },
  { id: 'domicile', label: 'Justificatifs de domicile', required: true },
  { id: 'imposition', label: 'Avis d\'imposition', required: true },
  { id: 'salaire', label: 'Bulletins de salaire', required: false },
  { id: 'notarie', label: 'Acte notarié', required: false },
  { id: 'amortissement', label: 'Tableau d\'amortissement', required: false },
  { id: 'autres', label: 'Autres', required: false }
];

// Liste complète des extensions interdites
export const FORBIDDEN_EXTENSIONS = [
  // Exécutables
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.vbs', '.jar',
  '.app', '.deb', '.rpm', '.dmg', '.pkg', '.run',
  // Scripts
  '.sh', '.bash', '.ps1', '.psm1', '.psd1', '.vb', '.js', '.jsx',
  '.ts', '.tsx', '.py', '.rb', '.pl', '.cgi',
  // Web dangereux
  '.php', '.php3', '.php4', '.php5', '.phtml', '.asp', '.aspx',
  '.jsp', '.jspx', '.cshtml', '.vbhtml',
  // Base de données
  '.sql', '.db', '.sqlite', '.mdb', '.accdb',
  // Archives potentiellement dangereuses
  '.7z', '.rar', '.tar', '.gz', '.bz2', '.xz', '.iso',
  // Autres
  '.dll', '.so', '.dylib', '.sys', '.drv'
];

// Magic numbers pour vérifier le vrai type de fichier
export const MAGIC_NUMBERS = {
  'application/pdf': { bytes: [0x25, 0x50, 0x44, 0x46], offset: 0 }, // %PDF
  'image/jpeg': { bytes: [0xFF, 0xD8, 0xFF], offset: 0 }, // JPEG
  'image/png': { bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], offset: 0 } // PNG
};

// Limites de taille
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_TOTAL_SIZE = 50 * 1024 * 1024; // 50 MB total

// Formats autorisés
export const ALLOWED_FORMATS = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
export const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];