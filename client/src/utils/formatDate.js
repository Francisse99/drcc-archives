/**
 * Formate une date ISO ou chaîne en format français lisible (ex: "15 mars 2024")
 * @param {string|Date} dateValue
 * @param {boolean} withTime
 * @returns {string}
 */
export const formatDate = (dateValue, withTime = false) => {
  if (!dateValue) return '—';
  try {
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return '—';

    if (withTime) {
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

export default formatDate;
