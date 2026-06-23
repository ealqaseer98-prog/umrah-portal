import { useRef } from "react";
import { MAX_FILES, MAX_SIZE, UPLOAD_HINT } from "../lib/forms";

// Controlled multi-file picker. value = File[]; onChange(File[])
export default function FileUpload({ value = [], onChange, disabled }) {
  const inputRef = useRef(null);

  const addFiles = (list) => {
    const incoming = Array.from(list);
    const merged = [...value];
    for (const file of incoming) {
      if (merged.length >= MAX_FILES) break;
      if (file.size > MAX_SIZE) {
        alert(`الملف "${file.name}" يتجاوز 10 ميجابايت.`);
        continue;
      }
      merged.push(file);
    }
    onChange(merged.slice(0, MAX_FILES));
  };

  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="upload">
      <div className="pick">
        <span className="hint">{UPLOAD_HINT}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={disabled || value.length >= MAX_FILES}
          onClick={() => inputRef.current?.click()}
        >
          + رفع ملف
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {value.length > 0 && (
        <div className="files">
          {value.map((file, i) => (
            <div className="file" key={i}>
              <span>{file.name} · {(file.size / 1024 / 1024).toFixed(1)} م.ب</span>
              {!disabled && <span className="rm" onClick={() => remove(i)}>إزالة</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
