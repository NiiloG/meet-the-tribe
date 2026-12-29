"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { compressImage } from "@/lib/imageUpload";
import { useLocale } from "@/context/LocaleContext";
import { onCardEnter, onCardLeave, CARD_SHADOW_REST, CARD_TRANSITION } from "@/lib/cardHover";

interface Staff { id: string; role: string; }

interface HostMember {
  id: string;
  name: string;
  role_en: string;
  role_es: string;
  bio_en: string;
  bio_es: string;
  image_path: string | null;
  active: boolean;
  sort_order: number;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const imgUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;

const BLANK: Omit<HostMember, "id" | "sort_order" | "active"> = {
  name: "", role_en: "", role_es: "", bio_en: "", bio_es: "", image_path: null,
};

export default function HostsSection({
  communitySlug,
  communityId: communityIdProp,
  staff,
}: {
  communitySlug: string;
  communityId?: string | null;
  staff?: Staff | null;
}) {
  const [members, setMembers] = useState<HostMember[]>([]);
  const [communityId, setCommunityId] = useState<string | null>(communityIdProp ?? null);
  const [modal, setModal] = useState<HostMember | "new" | null>(null);
  const { locale } = useLocale();

  useEffect(() => { loadAll(); }, [communitySlug]); // eslint-disable-line

  async function loadAll() {
    const sb = createClient();

    let resolvedId = communityIdProp ?? null;
    if (!resolvedId) {
      const { data: comm } = await sb.from("communities").select("id").eq("slug", communitySlug).single();
      if (!comm) return;
      resolvedId = comm.id;
    }
    setCommunityId(resolvedId);
    const { data } = await sb
      .from("community_members")
      .select("id, name, role_en, role_es, bio_en, bio_es, image_path, active, sort_order")
      .eq("community_id", resolvedId)
      .order("sort_order")
      .order("created_at");
    setMembers(staff ? (data ?? []) : (data ?? []).filter((m) => m.active));
  }

  if (!staff && members.length === 0) return null;

  const l = locale === "es";

  return (
    <>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: staff ? 12 : 0, gap: 16, flexWrap: "wrap" }}>
        <div />
        {staff && (
          <button
            onClick={() => setModal("new")}
            style={{ background: "#BE5A38", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}
          >
            + {l ? "Agregar persona" : "Add person"}
          </button>
        )}
      </div>

      {members.length === 0 && staff && (
        <p style={{ color: "#8C8475", fontSize: 13.5, fontStyle: "italic" }}>
          {l ? "Aún no hay perfiles. Haz clic en «+ Agregar persona»." : "No profiles yet — click \"+ Add person\" to create one."}
        </p>
      )}

      {/* Horizontal scroll row */}
      {members.length > 0 && (
        <div style={{ display: "flex", gap: 18, overflowX: "auto", paddingTop: 110, marginTop: -110, paddingLeft: 40, marginLeft: -40, paddingRight: 40, paddingBottom: 40, scrollbarWidth: "thin", scrollbarColor: "#C8BFB0 transparent" }}>
          {members.map((m) => (
            <HostCard key={m.id} member={m} staff={staff} locale={locale} onClick={() => setModal(m)} />
          ))}
          <div style={{ width: 1, flexShrink: 0 }} />
        </div>
      )}

      {/* Modal */}
      {modal !== null && (
        <HostModal
          member={modal === "new" ? null : modal}
          communityId={communityId}
          communitySlug={communitySlug}
          staff={staff}
          locale={locale}
          onClose={() => setModal(null)}
          onDone={async () => { setModal(null); await loadAll(); }}
        />
      )}
    </>
  );
}

// Show the visitor's language, falling back to the other one so a field filled
// in only one language never shows up blank.
function localized(m: { role_en: string; role_es: string; bio_en: string; bio_es: string }, es: boolean) {
  return {
    role: (es ? m.role_es || m.role_en : m.role_en || m.role_es) || "",
    bio:  (es ? m.bio_es  || m.bio_en  : m.bio_en  || m.bio_es)  || "",
  };
}

// ── Card ─────────────────────────────────────────────────────────────────────

function HostCard({ member, staff, locale, onClick }: {
  member: HostMember;
  staff?: Staff | null;
  locale: string;
  onClick: () => void;
}) {
  const l = locale === "es";
  const { role, bio } = localized(member, l);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      style={{
        width: 240,
        flexShrink: 0,
        border: "1px solid",
        borderColor: !member.active ? "#D8CDB8" : "#E4DBC9",
        borderRadius: 16,
        background: !member.active ? "#F2EDE4" : "#fff",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        opacity: !member.active ? 0.72 : 1,
        transition: CARD_TRANSITION,
        boxShadow: CARD_SHADOW_REST,
      }}
      onMouseEnter={(e) => onCardEnter(e.currentTarget as HTMLDivElement)}
      onMouseLeave={(e) => onCardLeave(e.currentTarget as HTMLDivElement)}
    >
      {staff && !member.active && (
        <div style={{ background: "#E8DFD0", borderBottom: "1px solid #D8CDB8", padding: "5px 12px", fontSize: 11, color: "#8C8475", fontStyle: "italic" }}>
          {l ? "Oculto para visitantes" : "Hidden from visitors"}
        </div>
      )}

      {/* Avatar / photo */}
      <div style={{ width: "100%", aspectRatio: "1 / 1", background: "linear-gradient(135deg,#E8DFD0,#C8BFB0)", position: "relative", overflow: "hidden", flexShrink: 0 }}>
        {member.image_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imgUrl(member.image_path)} alt={member.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 52, fontWeight: 700, color: "#8C8475", opacity: 0.6, lineHeight: 1 }}>
              {member.name ? member.name.charAt(0).toUpperCase() : "?"}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: "14px 14px 12px", display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#2A2723", marginBottom: 3, lineHeight: 1.2 }}>
          {member.name || <span style={{ color: "#B0A898" }}>{l ? "Sin nombre" : "Unnamed"}</span>}
        </div>
        {role && (
          <div style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", letterSpacing: ".08em", textTransform: "uppercase", color: "#BE5A38", marginBottom: 8 }}>
            {role}
          </div>
        )}
        {bio && (
          <p style={{ fontSize: 13, lineHeight: 1.55, color: "#5C564D", margin: 0, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {bio}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function HostModal({ member, communityId, communitySlug, staff, locale, onClose, onDone }: {
  member: HostMember | null;
  communityId: string | null;
  communitySlug: string;
  staff?: Staff | null;
  locale: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const isNew = member === null;
  const [mode, setMode] = useState<"view" | "edit">(isNew ? "edit" : "view");
  const initialDraft = useRef({ ...(member ?? BLANK), active: member?.active ?? true });
  const [draft, setDraft] = useState(initialDraft.current);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const sbRef = useRef(createClient());
  const downOnBackdrop = useRef(false);
  const l = locale === "es";

  const isDirty = mode === "edit" && (!!imgFile || JSON.stringify(draft) !== JSON.stringify(initialDraft.current));

  // Never throw away typed text silently: ask before closing with unsaved edits
  function requestClose() {
    if (saving) return;
    if (isDirty && !confirm(l ? "Tienes cambios sin guardar. ¿Descartarlos?" : "You have unsaved changes. Discard them?")) return;
    onClose();
  }

  function cancelEdit() {
    if (isNew) { requestClose(); return; }
    setDraft(initialDraft.current);
    setImgFile(null);
    setImgPreview(null);
    setErrMsg(null);
    setMode("view");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  function handleImg(file: File) {
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    setImgFile(file);
    setImgPreview(URL.createObjectURL(file));
  }

  async function save() {
    setErrMsg(null);
    if (!communityId) {
      setErrMsg(l ? "La comunidad aún no ha cargado. Inténtalo de nuevo en un momento." : "Community not loaded yet — try again in a moment.");
      return;
    }
    setSaving(true);
    const sb = sbRef.current;
    let imagePath = draft.image_path ?? null;
    let uploadedPath: string | null = null;

    try {
      if (imgFile) {
        const { full, ext } = await compressImage(imgFile);
        const path = `members/${communitySlug}/${crypto.randomUUID()}.${ext}`;
        const { error } = await sb.storage.from("gallery").upload(path, full, { upsert: false });
        if (error) throw new Error((l ? "No se pudo subir la foto: " : "Photo upload failed: ") + error.message);
        imagePath = uploadedPath = path;
      }

      const row = {
        community_id: communityId,
        name: draft.name,
        role_en: draft.role_en,
        role_es: draft.role_es,
        bio_en: draft.bio_en,
        bio_es: draft.bio_es,
        image_path: imagePath,
        active: draft.active,
      };

      // .select() makes a silent RLS refusal (0 rows, no error) detectable
      const { data, error } = isNew
        ? await sb.from("community_members").insert(row).select("id")
        : await sb.from("community_members").update(row).eq("id", member!.id).select("id");

      if (error) {
        throw new Error(error.message.includes("member_cap_reached")
          ? (l ? "Máximo 12 perfiles por comunidad." : "Maximum 12 profiles per community.")
          : error.message);
      }
      if (!data?.length) {
        throw new Error(l
          ? "No se guardó: la sesión pudo haber expirado. Vuelve a iniciar sesión e inténtalo de nuevo."
          : "Not saved — your session may have expired. Log in again and retry.");
      }
    } catch (e: unknown) {
      if (uploadedPath) await sb.storage.from("gallery").remove([uploadedPath]);
      setErrMsg(e instanceof Error ? e.message : String(e));
      setSaving(false);
      return;
    }

    // Replaced photo: remove the old file so it doesn't linger in storage
    if (uploadedPath && member?.image_path) {
      await sb.storage.from("gallery").remove([member.image_path]);
    }
    setSaving(false);
    await onDone();
  }

  async function remove() {
    if (!member || !confirm(l ? "¿Eliminar este perfil?" : "Delete this profile?")) return;
    setErrMsg(null);
    setSaving(true);
    const { data, error } = await sbRef.current.from("community_members").delete().eq("id", member.id).select("id");
    if (error || !data?.length) {
      setErrMsg(error?.message ?? (l ? "No se pudo eliminar el perfil." : "Couldn't delete the profile."));
      setSaving(false);
      return;
    }
    // Remove the photo too, or it stays in the bucket with nothing pointing at it
    if (member.image_path) {
      await sbRef.current.storage.from("gallery").remove([member.image_path]);
    }
    setSaving(false);
    await onDone();
  }

  const displayName  = draft.name || (l ? "Sin nombre" : "Unnamed");
  const { role: displayRole, bio: displayBio } = localized(draft, l);
  const photoSrc     = imgPreview ?? (draft.image_path ? imgUrl(draft.image_path) : null);

  return (
    <div
      // Close only on a real click on the backdrop — not when a text selection
      // started inside the form and the mouse was released outside it.
      onMouseDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (downOnBackdrop.current && e.target === e.currentTarget) requestClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 900, background: "rgba(22,18,14,.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#FAF6F0", borderRadius: 20, width: "min(680px, 100%)", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 32px 80px rgba(0,0,0,.35)", display: "flex", flexDirection: "column" }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "22px 28px 18px", borderBottom: "1px solid #E4DBC9" }}>
          <div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "#BE5A38", marginBottom: 4 }}>
              {l ? "Perfil" : "Profile"}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#2A2723" }}>{displayName}</div>
            {displayRole && <div style={{ fontSize: 12.5, color: "#8C8475", marginTop: 2 }}>{displayRole}</div>}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {staff && mode === "view" && (
              <button onClick={() => setMode("edit")} style={{ background: "#F0EAE0", border: "1px solid #D8CDB8", borderRadius: 7, padding: "7px 14px", fontSize: 13, color: "#2A2723", cursor: "pointer", fontFamily: "inherit" }}>
                {l ? "Editar" : "Edit"}
              </button>
            )}
            <button onClick={requestClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#8C8475", lineHeight: 1, padding: "4px 6px" }}>×</button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 28px 28px" }}>
          {mode === "view" ? (
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              {/* Photo */}
              <div style={{ width: 160, height: 160, borderRadius: 12, overflow: "hidden", background: "linear-gradient(135deg,#E8DFD0,#C8BFB0)", flexShrink: 0, position: "relative" }}>
                {photoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoSrc} alt={displayName} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 64, fontWeight: 700, color: "#8C8475", opacity: 0.6 }}>{draft.name.charAt(0).toUpperCase() || "?"}</span>
                  </div>
                )}
              </div>
              {/* Text */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <p style={{ fontSize: 15, lineHeight: 1.7, color: "#3A3530", margin: 0, whiteSpace: "pre-wrap" }}>{displayBio || <span style={{ color: "#B0A898" }}>{l ? "Sin biografía." : "No bio yet."}</span>}</p>
              </div>
            </div>
          ) : (
            <EditForm
              draft={draft}
              setDraft={setDraft}
              photoPreview={photoSrc}
              onImgChange={handleImg}
              saving={saving}
              errMsg={errMsg}
              isNew={isNew}
              locale={locale}
              onSave={save}
              onDelete={remove}
              onCancel={cancelEdit}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Edit form ─────────────────────────────────────────────────────────────────

function EditForm({ draft, setDraft, photoPreview, onImgChange, saving, errMsg, isNew, locale, onSave, onDelete, onCancel }: {
  draft: Omit<HostMember, "id" | "sort_order"> & { active: boolean };
  setDraft: React.Dispatch<React.SetStateAction<typeof draft>>;
  photoPreview: string | null;
  onImgChange: (f: File) => void;
  saving: boolean;
  errMsg: string | null;
  isNew: boolean;
  locale: string;
  onSave: () => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const l = locale === "es";

  function field(label: string, key: keyof typeof draft, multiline?: boolean) {
    const val = (draft[key] ?? "") as string;
    const props = {
      value: val,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setDraft((d) => ({ ...d, [key]: e.target.value })),
      style: {
        width: "100%",
        boxSizing: "border-box" as const,
        padding: "9px 12px",
        border: "1px solid #D8CDB8",
        borderRadius: 8,
        background: "#fff",
        fontFamily: "inherit",
        fontSize: 14,
        color: "#2A2723",
        outline: "none",
        resize: multiline ? "vertical" as const : undefined,
        minHeight: multiline ? 90 : undefined,
      },
    };
    return (
      <label style={{ display: "block", marginBottom: 14 }}>
        <span style={{ display: "block", fontSize: 11, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 5 }}>{label}</span>
        {multiline ? <textarea {...props} /> : <input {...props} />}
      </label>
    );
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
        {field(l ? "Nombre" : "Name", "name")}
        {field(l ? "Rol (inglés)" : "Role (English)", "role_en")}
        {field(l ? "Rol (español)" : "Role (Spanish)", "role_es")}
        <div />
        {field(l ? "Biografía (inglés)" : "Bio (English)", "bio_en", true)}
        {field(l ? "Biografía (español)" : "Bio (Spanish)", "bio_es", true)}
      </div>

      {/* Photo */}
      <label style={{ display: "block", marginBottom: 18 }}>
        <span style={{ display: "block", fontSize: 11, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 8 }}>{l ? "Foto" : "Photo"}</span>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {photoPreview && (
            <div style={{ width: 70, height: 70, borderRadius: 8, overflow: "hidden", border: "1px solid #D8CDB8", flexShrink: 0, position: "relative" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoPreview} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          )}
          <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImgChange(f); }}
            style={{ fontSize: 13, color: "#5C564D" }} />
        </div>
      </label>

      {/* Active toggle */}
      <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24, cursor: "pointer" }}>
        <input type="checkbox" checked={draft.active} onChange={(e) => setDraft((d) => ({ ...d, active: e.target.checked }))} />
        <span style={{ fontSize: 14, color: "#2A2723" }}>{l ? "Visible para visitantes" : "Visible to visitors"}</span>
      </label>

      {errMsg && (
        <p role="alert" style={{ fontSize: 13, color: "#BE3A18", background: "rgba(190,90,56,.07)", border: "1px solid rgba(190,90,56,.25)", borderRadius: 8, padding: "9px 13px", margin: "0 0 14px" }}>
          {errMsg}
        </p>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <button onClick={onSave} disabled={saving}
          style={{ background: "#BE5A38", color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", fontSize: 14, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
          {saving ? (l ? "Guardando…" : "Saving…") : (l ? "Guardar" : "Save")}
        </button>
        <button onClick={onCancel} disabled={saving}
          style={{ background: "#F0EAE0", border: "1px solid #D8CDB8", borderRadius: 8, padding: "10px 18px", fontSize: 14, color: "#2A2723", cursor: "pointer", fontFamily: "inherit" }}>
          {l ? "Cancelar" : "Cancel"}
        </button>
        {!isNew && (
          <button onClick={onDelete} disabled={saving}
            style={{ marginLeft: "auto", background: "none", border: "1px solid #D44", borderRadius: 8, padding: "10px 18px", fontSize: 13, color: "#D44", cursor: "pointer", fontFamily: "inherit" }}>
            {l ? "Eliminar" : "Delete"}
          </button>
        )}
      </div>
    </div>
  );
}
