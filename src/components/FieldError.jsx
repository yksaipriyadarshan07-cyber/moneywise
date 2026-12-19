import Icon from './Icon.jsx';

/** Inline validation message shown directly under a form field. */
export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p className="field-error" id={id} role="alert">
      <Icon name="alert" size={14} strokeWidth={2.1} />
      <span>{message}</span>
    </p>
  );
}
