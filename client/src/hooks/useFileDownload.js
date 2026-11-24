import { useState } from 'react';
import toast from 'react-hot-toast';
import { fichierService } from '../services/fichierService';
import { getErrorMessage } from '../utils/errorMessage';

export const useFileDownload = () => {
  const [downloadingId, setDownloadingId] = useState(null);

  const download = async (idFichier, nomFichier) => {
    setDownloadingId(idFichier);
    try {
      await fichierService.download(idFichier, nomFichier);
      toast.success(`Téléchargement de "${nomFichier}" terminé`);
    } catch (err) {
      const message = await getErrorMessage(
        err,
        err.response?.status === 404
          ? `Le fichier physique "${nomFichier}" est introuvable sur le serveur.`
          : 'Erreur lors du téléchargement du fichier'
      );
      toast.error(message, { duration: 6000 });
    } finally {
      setDownloadingId(null);
    }
  };

  return {
    download,
    downloadingId,
    isDownloading: (id) => downloadingId === id,
  };
};

export default useFileDownload;
