import { useState } from 'react';
import Swal from 'sweetalert2';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../styles/DocumentForm.css';

const DOCUMENT_TYPES = [
  { id: 'identite', label: 'Carte d\'identité ou passeport', required: true },
  { id: 'domicile', label: 'Justificatifs de domicile', required: true },
  { id: 'imposition', label: 'Avis d\'imposition', required: true },
  { id: 'salaire', label: 'Bulletins de salaire', required: false },
  { id: 'notarie', label: 'Acte notarié', required: false },
  { id: 'amortissement', label: 'Tableau d\'amortissement', required: false },
  { id: 'autres', label: 'Autres', required: false }
];

// Liste complète des extensions interdites
const FORBIDDEN_EXTENSIONS = [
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
const MAGIC_NUMBERS = {
  'application/pdf': { bytes: [0x25, 0x50, 0x44, 0x46], offset: 0 }, // %PDF
  'image/jpeg': { bytes: [0xFF, 0xD8, 0xFF], offset: 0 }, // JPEG
  'image/png': { bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], offset: 0 } // PNG
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_TOTAL_SIZE = 50 * 1024 * 1024; // 50 MB total

export default function DocumentForm() {
  const [files, setFiles] = useState({
    identite: null,
    domicile: null,
    imposition: null,
    salaire: null,
    notarie: null,
    amortissement: null,
    autres: null
  });

  const [fileHashes, setFileHashes] = useState({});

  // Sanitiser le nom de fichier
  const sanitizeFilename = (filename) => {
    // Remplacer les caractères dangereux
    return filename
      .replace(/[^a-zA-Z0-9._\-àâäéèêëïîôùûüÿçÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ]/g, '_')
      .substring(0, 255); // Limiter la longueur
  };

  // Vérifier si l'extension est interdite
  const hasForbiddenExtension = (filename) => {
    const lowerFilename = filename.toLowerCase();
    return FORBIDDEN_EXTENSIONS.some(ext => lowerFilename.endsWith(ext));
  };

  // Vérifier le magic number du fichier
  const verifyMagicNumber = async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const arr = new Uint8Array(e.target.result);
        
        for (const [mimeType, { bytes, offset }] of Object.entries(MAGIC_NUMBERS)) {
          let match = true;
          for (let i = 0; i < bytes.length; i++) {
            if (arr[offset + i] !== bytes[i]) {
              match = false;
              break;
            }
          }
          if (match) {
            resolve(mimeType);
            return;
          }
        }
        resolve(null);
      };
      
      reader.onerror = () => resolve(null);
      reader.readAsArrayBuffer(file.slice(0, 16)); // Lire les 16 premiers octets
    });
  };

  // Calculer le hash SHA-256 du fichier
  const calculateFileHash = async (file) => {
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return hashHex;
    } catch (error) {
      console.error('Erreur lors du calcul du hash:', error);
      return null;
    }
  };

  // Calculer la taille totale des fichiers
  const getTotalSize = (currentFiles) => {
    return Object.values(currentFiles).reduce((total, file) => {
      return total + (file ? file.size : 0);
    }, 0);
  };

  const handleFileChange = async (docId, event) => {
    const file = event.target.files[0];
    if (!file) return;

    // 1. Vérifier l'extension interdite
    if (hasForbiddenExtension(file.name)) {
      await Swal.fire({
        icon: 'error',
        title: 'Fichier bloqué',
        html: `
          <p>Ce type de fichier est interdit pour des raisons de sécurité.</p>
          <p><strong>Fichier:</strong> ${file.name}</p>
          <p>Seuls les fichiers PDF, JPG et PNG sont autorisés.</p>
        `,
        confirmButtonColor: '#d33'
      });
      event.target.value = '';
      return;
    }

    // 2. Vérifier le format (MIME type et extension)
    const allowedFormats = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png'];
    
    if (!allowedFormats.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      await Swal.fire({
        icon: 'error',
        title: 'Format non autorisé',
        text: 'Seuls les formats PDF, JPG et PNG sont acceptés',
        confirmButtonColor: '#2f4255'
      });
      event.target.value = '';
      return;
    }

    // 3. Vérifier la taille du fichier
    if (file.size > MAX_FILE_SIZE) {
      await Swal.fire({
        icon: 'error',
        title: 'Fichier trop volumineux',
        html: `
          <p>Le fichier dépasse la taille maximale autorisée.</p>
          <p><strong>Taille:</strong> ${(file.size / 1024 / 1024).toFixed(2)} MB</p>
          <p><strong>Maximum:</strong> ${MAX_FILE_SIZE / 1024 / 1024} MB</p>
        `,
        confirmButtonColor: '#2f4255'
      });
      event.target.value = '';
      return;
    }

    // 4. Vérifier la taille totale
    const newFiles = { ...files, [docId]: file };
    const totalSize = getTotalSize(newFiles);
    if (totalSize > MAX_TOTAL_SIZE) {
      await Swal.fire({
        icon: 'error',
        title: 'Quota dépassé',
        html: `
          <p>La taille totale de tous les fichiers dépasse le quota autorisé.</p>
          <p><strong>Total:</strong> ${(totalSize / 1024 / 1024).toFixed(2)} MB</p>
          <p><strong>Maximum:</strong> ${MAX_TOTAL_SIZE / 1024 / 1024} MB</p>
        `,
        confirmButtonColor: '#2f4255'
      });
      event.target.value = '';
      return;
    }

    // 5. Vérifier le magic number (vraie signature du fichier)
    const detectedMimeType = await verifyMagicNumber(file);
    
    if (!detectedMimeType) {
      await Swal.fire({
        icon: 'error',
        title: 'Fichier suspect',
        html: `
          <p>Le contenu du fichier ne correspond pas à son extension.</p>
          <p>Ceci peut indiquer un fichier corrompu ou malveillant.</p>
        `,
        confirmButtonColor: '#d33'
      });
      event.target.value = '';
      return;
    }

    // Vérifier que le type détecté correspond au type déclaré
    if (file.type && !file.type.includes(detectedMimeType.split('/')[1])) {
      await Swal.fire({
        icon: 'warning',
        title: 'Incohérence détectée',
        html: `
          <p>Le type réel du fichier ne correspond pas à son extension.</p>
          <p><strong>Type déclaré:</strong> ${file.type}</p>
          <p><strong>Type détecté:</strong> ${detectedMimeType}</p>
        `,
        confirmButtonColor: '#d33'
      });
      event.target.value = '';
      return;
    }

    // 6. Calculer le hash du fichier
    Swal.fire({
      title: 'Vérification en cours...',
      html: 'Analyse du fichier pour votre sécurité',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    const hash = await calculateFileHash(file);
    
    Swal.close();

    if (!hash) {
      await Swal.fire({
        icon: 'error',
        title: 'Erreur de vérification',
        text: 'Impossible de vérifier l\'intégrité du fichier',
        confirmButtonColor: '#2f4255'
      });
      event.target.value = '';
      return;
    }

    // Vérifier si le fichier n'a pas déjà été uploadé (même hash)
    const existingHash = Object.entries(fileHashes).find(([id, h]) => h === hash && id !== docId);
    if (existingHash) {
      await Swal.fire({
        icon: 'warning',
        title: 'Fichier en double',
        text: 'Ce fichier a déjà été téléchargé pour un autre document',
        confirmButtonColor: '#2f4255'
      });
      event.target.value = '';
      return;
    }

    // 7. Sanitiser le nom de fichier
    const sanitizedName = sanitizeFilename(file.name);
    
    // Créer un nouveau fichier avec le nom sanitisé
    const sanitizedFile = new File([file], sanitizedName, { type: file.type });
    
    // Tout est OK, on peut ajouter le fichier
    setFiles(prev => ({
      ...prev,
      [docId]: sanitizedFile
    }));

    setFileHashes(prev => ({
      ...prev,
      [docId]: hash
    }));

    await Swal.fire({
      icon: 'success',
      title: 'Fichier vérifié',
      html: `
        <p><strong>Nom:</strong> ${sanitizedName}</p>
        <p><strong>Type:</strong> ${detectedMimeType}</p>
        <p><strong>Taille:</strong> ${formatFileSize(file.size)}</p>
        <p><strong>Hash:</strong> ${hash.substring(0, 16)}...</p>
      `,
      confirmButtonColor: '#2f4255',
      timer: 3000
    });
  };

  const handleSubmit = () => {
    const requiredDocs = DOCUMENT_TYPES.filter(doc => doc.required);
    const allRequiredUploaded = requiredDocs.every(doc => files[doc.id]);
    
    if (allRequiredUploaded) {
      // Préparer les données à envoyer avec les hash
      const submissionData = Object.entries(files).reduce((acc, [key, file]) => {
        if (file) {
          acc[key] = {
            name: file.name,
            size: file.size,
            type: file.type,
            hash: fileHashes[key],
            lastModified: file.lastModified
          };
        }
        return acc;
      }, {});

      Swal.fire({
        icon: 'success',
        title: 'Documents soumis !',
        html: `
          <p>Vos documents ont été envoyés avec succès</p>
          <p><strong>Nombre de fichiers:</strong> ${Object.keys(submissionData).length}</p>
          <p><strong>Taille totale:</strong> ${formatFileSize(getTotalSize(files))}</p>
        `,
        confirmButtonColor: '#2f4255',
        timer: 3000
      });

      console.log('Documents soumis avec hash:', submissionData);
      
      setTimeout(() => {
        setFiles({
          identite: null,
          domicile: null,
          imposition: null,
          salaire: null,
          notarie: null,
          amortissement: null,
          autres: null
        });
        setFileHashes({});
      }, 3000);
    } else {
      Swal.fire({
        icon: 'warning',
        title: 'Documents manquants',
        text: 'Veuillez télécharger tous les documents obligatoires (*)',
        confirmButtonColor: '#2f4255'
      });
    }
  };

  const removeFile = (docId) => {
    Swal.fire({
      title: 'Supprimer ce fichier ?',
      text: 'Cette action est irréversible',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#2f4255',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        setFiles(prev => ({
          ...prev,
          [docId]: null
        }));
        setFileHashes(prev => {
          const newHashes = { ...prev };
          delete newHashes[docId];
          return newHashes;
        });
        Swal.fire({
          icon: 'success',
          title: 'Supprimé !',
          text: 'Le fichier a été supprimé',
          confirmButtonColor: '#2f4255',
          timer: 2000,
          showConfirmButton: false
        });
      }
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  };

  // Calculer l'utilisation du quota
  const currentTotalSize = getTotalSize(files);
  const quotaPercentage = (currentTotalSize / MAX_TOTAL_SIZE) * 100;

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-10 col-xl-8">
          <div className="form-wrapper">
            <div className="form-header">
              <img 
                src="https://mncpatrimoine.fr/images/remove_logo-removebg-preview.png" 
                alt="Logo" 
                className="form-logo"
              />
              <h3 className="form-title">Dépôt de Documents Sécurisé</h3>
            </div>

            <div className="p-3 p-md-4">
              <p className="form-description mb-4">
                Veuillez télécharger les documents requis ci-dessous. Les champs marqués d'un astérisque (*) sont obligatoires.
              </p>

              {/* Barre de quota */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <small className="text-muted">Utilisation du quota</small>
                  <small className="text-muted">
                    {formatFileSize(currentTotalSize)} / {formatFileSize(MAX_TOTAL_SIZE)}
                  </small>
                </div>
                <div className="progress" style={{ height: '8px' }}>
                  <div 
                    className={`progress-bar ${quotaPercentage > 80 ? 'bg-danger' : quotaPercentage > 60 ? 'bg-warning' : 'bg-success'}`}
                    role="progressbar" 
                    style={{ width: `${quotaPercentage}%` }}
                    aria-valuenow={quotaPercentage} 
                    aria-valuemin="0" 
                    aria-valuemax="100"
                  />
                </div>
              </div>

              <div className="row g-3 g-md-4 mb-4">
                {DOCUMENT_TYPES.map((doc) => (
                  <div key={doc.id} className="col-12 col-md-6">
                    <div className="field-card h-100">
                      <label className="field-label">
                        <span className="field-title">
                          {doc.label} {doc.required && <span className="required">*</span>}
                        </span>
                      </label>
                      
                      {!files[doc.id] ? (
                        <div className="upload-wrapper">
                          <input
                            type="file"
                            id={doc.id}
                            onChange={(e) => handleFileChange(doc.id, e)}
                            className="file-input"
                            accept=".pdf,.jpg,.jpeg,.png"
                          />
                          <label htmlFor={doc.id} className="dropzone">
                            <svg className="upload-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M32 8C28.5 8 25.5 9.5 23.5 12C21 11 18 11.5 15.5 13.5C13 15.5 11.5 18.5 12 21.5C8.5 22.5 6 25.5 6 29.5C6 34 9.5 37.5 14 38V38H24V30H20L32 18L44 30H40V38H50C54.5 37.5 58 34 58 29.5C58 25 54.5 21.5 50 21.5C50 16.5 46 12 41 12C38.5 12 36 13 34.5 15C33.5 11 32 8 32 8Z" fill="#4A90E2"/>
                              <path d="M28 34H36V52H28V34Z" fill="#4A90E2"/>
                              <path d="M32 54L24 46H40L32 54Z" fill="#4A90E2"/>
                            </svg>
                            <span className="upload-text">Cliquez pour télécharger</span>
                          </label>
                        </div>
                      ) : (
                        <div className="file-preview">
                          <div className="file-info">
                            
                            <span className="filename">{files[doc.id].name}</span>
                            <span className="filesize">({formatFileSize(files[doc.id].size)})</span>
                            {fileHashes[doc.id] && (
                              <small className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
                                 {fileHashes[doc.id].substring(0, 12)}...
                              </small>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(doc.id)}
                            className="remove-btn"
                            aria-label="Supprimer le fichier"
                          >
                            <span className="remove-icon">❌</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button onClick={handleSubmit} className="submit-btn mb-4">
                Soumettre les Documents
              </button>

              
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}