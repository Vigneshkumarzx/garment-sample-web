/**
 * Splits text into masked words and characters for kinetic typography.
 * Screen readers get the plain string via aria-label.
 */
export default function Split({ text, className = '', as: Tag = 'span' }) {
  const words = text.split(' ');
  return (
    <Tag className={`split ${className}`} aria-label={text}>
      {words.map((word, wi) => (
        <span className="split__word" aria-hidden="true" key={wi}>
          {[...word].map((ch, ci) => (
            <span className="split__char" key={ci}>
              {ch}
            </span>
          ))}
          {wi < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
