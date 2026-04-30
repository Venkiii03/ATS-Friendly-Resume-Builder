const storageKey = "resume-studio-items";
const ResumeCore = window.ResumeCore;

const resumeForm = document.getElementById("resumeForm");
const resumeList = document.getElementById("resumeList");
const resumePreview = document.getElementById("resumePreview");
const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const resetButton = document.getElementById("resetButton");
const deleteButton = document.getElementById("deleteButton");
const statusText = document.getElementById("statusText");
const resumeCount = document.getElementById("resumeCount");
const activeTemplateLabel = document.getElementById("activeTemplateLabel");
const previewTitle = document.getElementById("previewTitle");
const searchInput = document.getElementById("searchInput");
const sampleButton = document.getElementById("sampleButton");
const printButton = document.getElementById("printButton");
const previewToggle = document.getElementById("previewToggle");
const previewExitButton = document.getElementById("previewExitButton");
const importInput = document.getElementById("importInput");
const rewriteBulletsButton = document.getElementById("rewriteBulletsButton");
const jobDescription = document.getElementById("jobDescription");
const atsInsights = document.getElementById("atsInsights");
const fitInsights = document.getElementById("fitInsights");
const sectionToggleList = document.getElementById("sectionToggleList");

let resumes = loadResumes();
let activeResumeId = resumes[0]?.id ?? null;
let searchTerm = "";
let isPrintPreview = false;

renderSectionToggles();
applyDefaultsToForm();
document.body.dataset.theme = "dark";

if (activeResumeId) {
  const activeResume = getActiveResume();
  if (activeResume) {
    fillForm(activeResume);
    setEditorMode(true);
  }
} else {
  setEditorMode(false);
}

render();

resumeForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const draft = ResumeCore.normalizeResume(getFormData(), {
    id: activeResumeId,
    updatedAt: new Date().toISOString(),
  });

  const existing = resumes.find((item) => item.id === draft.id);
  resumes = ResumeCore.upsertResume(resumes, draft);
  activeResumeId = draft.id;

  persist();
  setEditorMode(true);
  fillForm(draft);
  setStatus(existing ? "Resume updated." : "Resume created.");
  render();
});

resetButton.addEventListener("click", () => {
  activeResumeId = null;
  resumeForm.reset();
  applyDefaultsToForm();
  setEditorMode(false);
  setStatus("Started a new blank resume.");
  render();
});

deleteButton.addEventListener("click", () => {
  if (!activeResumeId) {
    return;
  }

  const current = resumes.find((item) => item.id === activeResumeId);
  if (!current) {
    return;
  }

  const confirmed = window.confirm(`Delete ${current.fullName}'s resume?`);
  if (!confirmed) {
    return;
  }

  resumes = ResumeCore.deleteResume(resumes, activeResumeId);
  activeResumeId = resumes[0]?.id ?? null;
  persist();

  if (activeResumeId) {
    fillForm(resumes.find((item) => item.id === activeResumeId));
    setEditorMode(true);
  } else {
    resumeForm.reset();
    applyDefaultsToForm();
    setEditorMode(false);
  }

  setStatus(`Deleted ${current.fullName}.`);
  render();
});

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  renderList();
});

sampleButton.addEventListener("click", () => {
  const sample = ResumeCore.createSampleResume();
  resumes = ResumeCore.upsertResume(resumes, sample);
  activeResumeId = sample.id;
  persist();
  fillForm(sample);
  setEditorMode(true);
  setStatus("Loaded a sample resume for quick testing.");
  render();
});

printButton.addEventListener("click", () => {
  const activeResume = getActiveResume();
  if (!activeResume) {
    setStatus("Create or select a resume before exporting.");
    return;
  }

  document.title = `${activeResume.fullName} Resume`;
  setStatus("Opening print dialog. Choose Save as PDF to export.");
  window.print();
});

previewToggle.addEventListener("click", () => {
  setPrintPreview(true);
});

previewExitButton.addEventListener("click", () => {
  setPrintPreview(false);
});

importInput.addEventListener("change", async () => {
  const file = importInput.files?.[0];
  if (!file) {
    return;
  }

  const text = await file.text();
  const importedResume = ResumeCore.importResumeData(text);
  resumes = ResumeCore.upsertResume(resumes, importedResume);
  activeResumeId = importedResume.id;
  persist();
  fillForm(importedResume);
  setEditorMode(true);
  setStatus(`Imported resume from ${file.name}.`);
  render();
  importInput.value = "";
});

rewriteBulletsButton.addEventListener("click", () => {
  const field = document.getElementById("experience");
  field.value = ResumeCore.rewriteBullets(field.value).join("\n");
  setStatus("Rewrote experience bullets with stronger action verbs.");
  render();
});

jobDescription.addEventListener("input", renderAtsInsights);

sectionToggleList.addEventListener("change", () => {
  renderPreview(getPreviewResume());
  renderAtsInsights();
  renderFitInsights();
});

document.querySelectorAll("[data-clear-section]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.clearSection);
    if (!target) {
      return;
    }

    target.value = "";
    setStatus(`Cleared ${button.dataset.clearSection}.`);
    renderPreview(getPreviewResume());
    renderAtsInsights();
    renderFitInsights();
  });
});

["fullName", "jobTitle", "email", "phone", "website", "linkedin", "address", "summary", "skills", "experience", "education", "achievements", "template", "accentColor", "pageTarget", "fitMode"].forEach((id) => {
  document.getElementById(id).addEventListener("input", () => {
    renderPreview(getPreviewResume());
    renderAtsInsights();
    renderFitInsights();
    updateTemplateLabel();
    previewTitle.textContent = `${ResumeCore.getTemplateLabel(document.getElementById("template").value)} Preview`;
  });
  document.getElementById(id).addEventListener("change", () => {
    renderPreview(getPreviewResume());
    renderAtsInsights();
    renderFitInsights();
    updateTemplateLabel();
    previewTitle.textContent = `${ResumeCore.getTemplateLabel(document.getElementById("template").value)} Preview`;
  });
});

function loadResumes() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((item) => ResumeCore.normalizeResume(item)) : [];
  } catch (error) {
    console.error("Failed to load resumes", error);
    return [];
  }
}

function persist() {
  localStorage.setItem(storageKey, JSON.stringify(resumes));
}

function render() {
  renderList();
  updateTemplateLabel();

  const previewResume = getPreviewResume();
  resumeCount.textContent = String(resumes.length);
  previewTitle.textContent = `${ResumeCore.getTemplateLabel(previewResume?.template || document.getElementById("template").value)} Preview`;

  renderPreview(previewResume);
  renderAtsInsights();
  renderFitInsights();
}

function renderList() {
  const filtered = resumes.filter((resume) => {
    if (!searchTerm) {
      return true;
    }

    const haystack = `${resume.fullName} ${resume.jobTitle}`.toLowerCase();
    return haystack.includes(searchTerm);
  });

  if (filtered.length === 0) {
    resumeList.innerHTML = `
      <p class="empty-state">
        ${resumes.length === 0
          ? "No resumes saved yet. Start with the form, import a resume, or load the sample."
          : "No resumes matched your search."}
      </p>
    `;
    return;
  }

  resumeList.innerHTML = filtered.map((resume) => ResumeCore.renderResumeCard(resume, resume.id === activeResumeId)).join("");

  resumeList.querySelectorAll("[data-action='edit']").forEach((button) => {
    button.addEventListener("click", () => {
      const selected = resumes.find((item) => item.id === button.dataset.id);
      if (!selected) {
        return;
      }

      activeResumeId = selected.id;
      fillForm(selected);
      setEditorMode(true);
      setStatus(`Editing ${selected.fullName}.`);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  resumeList.querySelectorAll("[data-action='duplicate']").forEach((button) => {
    button.addEventListener("click", () => {
      const duplicate = ResumeCore.duplicateResume(resumes, button.dataset.id);
      if (!duplicate) {
        return;
      }

      resumes = [duplicate, ...resumes];
      activeResumeId = duplicate.id;
      persist();
      fillForm(duplicate);
      setEditorMode(true);
      setStatus(`Duplicated ${duplicate.fullName}.`);
      render();
    });
  });

  resumeList.querySelectorAll("[data-action='delete']").forEach((button) => {
    button.addEventListener("click", () => {
      const selected = resumes.find((item) => item.id === button.dataset.id);
      if (!selected) {
        return;
      }

      const confirmed = window.confirm(`Delete ${selected.fullName}'s resume?`);
      if (!confirmed) {
        return;
      }

      resumes = ResumeCore.deleteResume(resumes, selected.id);
      if (selected.id === activeResumeId) {
        activeResumeId = resumes[0]?.id ?? null;

        if (activeResumeId) {
          fillForm(resumes.find((item) => item.id === activeResumeId));
          setEditorMode(true);
        } else {
          resumeForm.reset();
          applyDefaultsToForm();
          setEditorMode(false);
        }
      }

      persist();
      setStatus(`Deleted ${selected.fullName}.`);
      render();
    });
  });
}

function renderPreview(resume) {
  if (!resume) {
    renderEmptyPreview();
    return;
  }

  resumePreview.innerHTML = ResumeCore.renderResumePreview(resume);
}

function renderEmptyPreview() {
  resumePreview.innerHTML = `
    <div class="preview-empty">
      <div>
        <h3>Your resume preview will appear here</h3>
        <p>Fill the editor or load the sample resume to start.</p>
      </div>
    </div>
  `;
}

function renderAtsInsights() {
  const previewResume = getPreviewResume();
  if (!previewResume) {
    atsInsights.innerHTML = `<p class="empty-state">Create or select a resume to view ATS insights.</p>`;
    return;
  }

  const analysis = ResumeCore.analyzeResumeMatch(previewResume, jobDescription.value);
  atsInsights.innerHTML = `
    <div class="score-card">
      <p class="score-label">ATS Score</p>
      <p class="score-value">${analysis.atsScore}<span>/100</span></p>
    </div>
    <div class="insight-group">
      <h3>Matched keywords</h3>
      <p>${analysis.matchedKeywords.length ? analysis.matchedKeywords.slice(0, 12).join(", ") : "Add a job description to compare keyword overlap."}</p>
    </div>
    <div class="insight-group">
      <h3>Missing keywords</h3>
      <p>${analysis.missingKeywords.length ? analysis.missingKeywords.join(", ") : "No obvious keyword gaps detected."}</p>
    </div>
    <div class="insight-group">
      <h3>Suggestions</h3>
      <ul class="template-list">
        ${analysis.suggestions.map((suggestion) => `<li>${ResumeCore.escapeHtml(suggestion)}</li>`).join("") || "<li>Your resume is in good shape. Tailor it for each role.</li>"}
      </ul>
    </div>
  `;
}

function renderFitInsights() {
  const previewResume = getPreviewResume();
  if (!previewResume) {
    fitInsights.innerHTML = "";
    return;
  }

  const fit = ResumeCore.analyzePageFit(previewResume);
  fitInsights.innerHTML = `
    <div class="score-card">
      <p class="score-label">Length Control</p>
      <p class="score-value">${fit.estimatedFittedPages}<span> page estimate</span></p>
    </div>
    <div class="insight-group">
      <h3>Target</h3>
      <p>${fit.targetPages} page${fit.targetPages === 1 ? "" : "s"} with ${fit.fitMode} fit mode.</p>
    </div>
    <div class="insight-group">
      <h3>Before fit</h3>
      <p>Estimated around ${fit.estimatedOriginalPages} page${fit.estimatedOriginalPages === 1 ? "" : "s"} before compression.</p>
    </div>
    <div class="insight-group">
      <h3>Recommendations</h3>
      <ul class="template-list">
        ${fit.recommendations.map((item) => `<li>${ResumeCore.escapeHtml(item)}</li>`).join("")}
      </ul>
    </div>
  `;
}

function renderSectionToggles() {
  sectionToggleList.innerHTML = ResumeCore.sectionKeys.map((key) => `
    <label class="section-toggle">
      <input type="checkbox" value="${key}" checked>
      <span>${formatSectionLabel(key)}</span>
    </label>
  `).join("");
}

function fillForm(resume) {
  document.getElementById("fullName").value = resume.fullName;
  document.getElementById("jobTitle").value = resume.jobTitle;
  document.getElementById("email").value = resume.email;
  document.getElementById("phone").value = resume.phone;
  document.getElementById("website").value = resume.website;
  document.getElementById("linkedin").value = resume.linkedin;
  document.getElementById("address").value = resume.address;
  document.getElementById("summary").value = resume.summary;
  document.getElementById("template").value = resume.template;
  document.getElementById("accentColor").value = resume.accentColor;
  document.getElementById("pageTarget").value = resume.pageTarget;
  document.getElementById("fitMode").value = resume.fitMode;
  document.getElementById("skills").value = resume.skills.join("\n");
  document.getElementById("experience").value = resume.experience.join("\n");
  document.getElementById("education").value = resume.education.join("\n");
  document.getElementById("achievements").value = resume.achievements.join("\n");

  sectionToggleList.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = resume.visibleSections.includes(input.value);
  });
}

function applyDefaultsToForm() {
  document.getElementById("template").value = "ats";
  document.getElementById("accentColor").value = "#111111";
  document.getElementById("pageTarget").value = "1";
  document.getElementById("fitMode").value = "auto";
  sectionToggleList.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = true;
  });
}

function getFormData() {
  const formData = new FormData(resumeForm);
  return {
    fullName: formData.get("fullName"),
    jobTitle: formData.get("jobTitle"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    website: formData.get("website"),
    linkedin: formData.get("linkedin"),
    address: formData.get("address"),
    summary: formData.get("summary"),
    template: formData.get("template"),
    accentColor: formData.get("accentColor"),
    pageTarget: formData.get("pageTarget"),
    fitMode: formData.get("fitMode"),
    skills: formData.get("skills"),
    experience: formData.get("experience"),
    education: formData.get("education"),
    achievements: formData.get("achievements"),
    visibleSections: getVisibleSections(),
  };
}

function getActiveResume() {
  return resumes.find((item) => item.id === activeResumeId) ?? null;
}

function getPreviewResume() {
  const hasAnyContent = ["fullName", "jobTitle", "summary", "skills", "experience", "education", "achievements"]
    .some((id) => document.getElementById(id).value.trim());

  if (hasAnyContent || activeResumeId) {
    return ResumeCore.normalizeResume(getFormData(), {
      id: activeResumeId || undefined,
    });
  }

  return getActiveResume();
}

function getVisibleSections() {
  return [...sectionToggleList.querySelectorAll("input[type='checkbox']:checked")].map((input) => input.value);
}

function setEditorMode(isEditing) {
  formTitle.textContent = isEditing ? "Update Resume" : "Create Resume";
  submitButton.textContent = isEditing ? "Update Resume" : "Save Resume";
  deleteButton.hidden = !isEditing;
}

function setStatus(message) {
  statusText.textContent = message;
}

function updateTemplateLabel() {
  const currentTemplate = document.getElementById("template").value;
  activeTemplateLabel.textContent = ResumeCore.getTemplateLabel(currentTemplate);
}

function formatSectionLabel(key) {
  if (key === "summary") {
    return "Professional Summary";
  }

  if (key === "achievements") {
    return "Certifications / Achievements";
  }

  return key.charAt(0).toUpperCase() + key.slice(1);
}

function setPrintPreview(enabled) {
  isPrintPreview = enabled;
  document.body.classList.toggle("print-preview", enabled);
  previewExitButton.hidden = !enabled;
  previewToggle.textContent = enabled ? "Preview On" : "Print Preview";
  setStatus(enabled ? "Print preview enabled." : "Returned to dashboard view.");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
