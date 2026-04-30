(function (globalScope) {
  const templateLabels = {
    ats: "ATS Standard",
    classic: "Classic",
    compact: "Compact",
    modern: "Modern",
    executive: "Executive",
    minimal: "Minimal",
  };

  const sectionKeys = ["summary", "skills", "experience", "education", "achievements"];
  const atsKeywords = [
    "experience",
    "skills",
    "education",
    "leadership",
    "project",
    "analysis",
    "management",
    "development",
  ];
  const actionVerbs = [
    "Built",
    "Led",
    "Improved",
    "Delivered",
    "Implemented",
    "Designed",
    "Managed",
    "Reduced",
    "Increased",
    "Optimized",
  ];

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function splitLines(value) {
    return String(value ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function createId() {
    if (typeof globalScope.crypto?.randomUUID === "function") {
      return globalScope.crypto.randomUUID();
    }

    return `resume-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function normalizeColor(value) {
    const color = String(value ?? "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#111111";
  }

  function normalizeLines(value) {
    return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : splitLines(value);
  }

  function normalizeVisibleSections(visibleSections) {
    const source = Array.isArray(visibleSections) ? visibleSections : sectionKeys;
    return sectionKeys.filter((key) => source.includes(key));
  }

  function normalizeResume(input, overrides = {}) {
    const resume = { ...input, ...overrides };

    return {
      id: resume.id || createId(),
      fullName: String(resume.fullName ?? "").trim(),
      jobTitle: String(resume.jobTitle ?? "").trim(),
      email: String(resume.email ?? "").trim(),
      phone: String(resume.phone ?? "").trim(),
      website: String(resume.website ?? "").trim(),
      linkedin: String(resume.linkedin ?? "").trim(),
      address: String(resume.address ?? "").trim(),
      summary: String(resume.summary ?? "").trim(),
      template: Object.keys(templateLabels).includes(resume.template) ? resume.template : "ats",
      accentColor: normalizeColor(resume.accentColor),
      skills: normalizeLines(resume.skills),
      experience: normalizeLines(resume.experience),
      education: normalizeLines(resume.education),
      achievements: normalizeLines(resume.achievements),
      visibleSections: normalizeVisibleSections(resume.visibleSections),
      pageTarget: ["1", "2"].includes(String(resume.pageTarget ?? "")) ? String(resume.pageTarget) : "1",
      fitMode: ["auto", "standard", "compact"].includes(String(resume.fitMode ?? "")) ? String(resume.fitMode) : "auto",
      updatedAt: resume.updatedAt || new Date().toISOString(),
    };
  }

  function upsertResume(list, resume) {
    const normalized = normalizeResume(resume);
    const exists = list.some((item) => item.id === normalized.id);

    if (!exists) {
      return [normalized, ...list];
    }

    return list.map((item) => item.id === normalized.id ? normalized : item);
  }

  function deleteResume(list, id) {
    return list.filter((item) => item.id !== id);
  }

  function duplicateResume(list, id) {
    const target = list.find((item) => item.id === id);

    if (!target) {
      return null;
    }

    return normalizeResume({
      ...target,
      id: createId(),
      fullName: `${target.fullName} Copy`,
      updatedAt: new Date().toISOString(),
    });
  }

  function getTemplateLabel(template) {
    return templateLabels[template] || "ATS Standard";
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  }

  function renderResumeCard(resume, isActive) {
    return `
      <article class="resume-card${isActive ? " active" : ""}">
        <h3>${escapeHtml(resume.fullName || "Untitled Resume")}</h3>
        <p>${escapeHtml(resume.jobTitle || "No role added yet")}</p>
        <p class="resume-card-meta">${escapeHtml(getTemplateLabel(resume.template))} template</p>
        <p>Updated ${escapeHtml(formatDate(resume.updatedAt))}</p>
        <div class="resume-card-actions">
          <button class="action-button edit" type="button" data-action="edit" data-id="${escapeHtml(resume.id)}">Edit</button>
          <button class="action-button duplicate" type="button" data-action="duplicate" data-id="${escapeHtml(resume.id)}">Duplicate</button>
          <button class="action-button delete" type="button" data-action="delete" data-id="${escapeHtml(resume.id)}">Delete</button>
        </div>
      </article>
    `;
  }

  function renderResumePreview(resumeInput) {
    const resume = normalizeResume(resumeInput);
    const fittedResume = compressResumeForTarget(resume);
    const accentStyle = `style="--accent:${escapeHtml(resume.accentColor)}"`;
    const densityClass = getDensityClass(fittedResume);
    const summary = renderSummarySection(fittedResume);
    const skills = renderListSection("Skills", fittedResume.skills, "skills", fittedResume.visibleSections);
    const experience = renderListSection("Professional Experience", fittedResume.experience, "experience", fittedResume.visibleSections);
    const education = renderListSection("Education", fittedResume.education, "education", fittedResume.visibleSections);
    const achievements = renderListSection("Certifications and Achievements", fittedResume.achievements, "achievements", fittedResume.visibleSections);
    const fitNote = renderFitNote(resume, fittedResume);

    if (resume.template === "ats") {
      return `
        <section class="template ats ${densityClass}" ${accentStyle}>
          ${renderHeader(fittedResume)}
          ${summary}
          ${skills}
          ${experience}
          ${education}
          ${achievements}
          ${fitNote}
          <p class="print-note">ATS note: keep the exported PDF text-based, avoid tables, icons, and images.</p>
        </section>
      `;
    }

    if (resume.template === "minimal") {
      return `
        <section class="template minimal ${densityClass}" ${accentStyle}>
          ${renderHeader(fittedResume)}
          ${summary}
          ${experience}
          ${skills}
          ${education}
          ${achievements}
          ${fitNote}
        </section>
      `;
    }

    if (resume.template === "executive") {
      return `
        <section class="template executive ${densityClass}" ${accentStyle}>
          ${renderHeader(fittedResume)}
          ${summary}
          <div class="template-grid">
            <div>
              ${experience}
              ${achievements}
            </div>
            <div>
              ${skills}
              ${education}
            </div>
          </div>
          ${fitNote}
        </section>
      `;
    }

    if (resume.template === "modern") {
      return `
        <section class="template modern ${densityClass}" ${accentStyle}>
          <aside class="template-sidebar">
            ${renderHeader(fittedResume)}
            ${skills}
            ${achievements}
            ${education}
          </aside>
          <div class="template-main">
            ${summary}
            ${experience}
          </div>
          ${fitNote}
        </section>
      `;
    }

    if (resume.template === "compact") {
      return `
        <section class="template compact ${densityClass}" ${accentStyle}>
          ${renderHeader(fittedResume)}
          ${summary}
          <div class="template-grid">
            <div>
              ${skills}
              ${education}
            </div>
            <div>
              ${experience}
              ${achievements}
            </div>
          </div>
          ${fitNote}
        </section>
      `;
    }

    return `
      <section class="template classic ${densityClass}" ${accentStyle}>
        ${renderHeader(fittedResume)}
        ${summary}
        ${skills}
        ${experience}
        ${education}
        ${achievements}
        ${fitNote}
      </section>
    `;
  }

  function compressResumeForTarget(resume) {
    const normalized = normalizeResume(resume);
    const limits = getSectionLimits(normalized.pageTarget, normalized.fitMode);

    return {
      ...normalized,
      summary: truncateText(normalized.summary, limits.summaryChars),
      skills: normalized.skills.slice(0, limits.skills),
      experience: normalized.experience.slice(0, limits.experience).map((item) => truncateText(item, limits.lineChars)),
      education: normalized.education.slice(0, limits.education).map((item) => truncateText(item, limits.lineChars)),
      achievements: normalized.achievements.slice(0, limits.achievements).map((item) => truncateText(item, limits.lineChars)),
    };
  }

  function getSectionLimits(pageTarget, fitMode) {
    if (pageTarget === "2") {
      return fitMode === "compact"
        ? { summaryChars: 420, skills: 10, experience: 8, education: 5, achievements: 5, lineChars: 90 }
        : { summaryChars: 520, skills: 12, experience: 10, education: 6, achievements: 6, lineChars: 120 };
    }

    if (fitMode === "standard") {
      return { summaryChars: 320, skills: 8, experience: 5, education: 4, achievements: 4, lineChars: 88 };
    }

    return { summaryChars: 260, skills: 6, experience: 4, education: 3, achievements: 3, lineChars: 74 };
  }

  function truncateText(value, maxChars) {
    const text = String(value ?? "").trim();
    if (!text || text.length <= maxChars) {
      return text;
    }

    return `${text.slice(0, Math.max(0, maxChars - 3)).trimEnd()}...`;
  }

  function getDensityClass(resume) {
    if (resume.pageTarget === "2" && resume.fitMode === "standard") {
      return "density-regular";
    }

    if (resume.pageTarget === "2") {
      return "density-compact";
    }

    return resume.fitMode === "standard" ? "density-compact" : "density-tight";
  }

  function estimateResumePages(resume) {
    const normalized = normalizeResume(resume);
    const units =
      Math.ceil(normalized.summary.length / 90) +
      (normalized.skills.length * 0.8) +
      (normalized.experience.length * 1.8) +
      (normalized.education.length * 1.1) +
      (normalized.achievements.length * 1.1) +
      (normalized.visibleSections.length * 1.2) +
      6;

    return Math.max(1, Math.ceil(units / 14));
  }

  function renderFitNote(originalResume, fittedResume) {
    const originalPages = estimateResumePages(originalResume);
    const fittedPages = estimateResumePages(fittedResume);
    const targetLabel = `${fittedResume.pageTarget} page${fittedResume.pageTarget === "1" ? "" : "s"}`;

    return `
      <p class="fit-note">
        Fit mode: targeting ${targetLabel}. Estimated length changed from about ${originalPages} page${originalPages === 1 ? "" : "s"}
        to about ${Math.min(Number(fittedResume.pageTarget), fittedPages)} page${Math.min(Number(fittedResume.pageTarget), fittedPages) === 1 ? "" : "s"}.
      </p>
    `;
  }

  function renderHeader(resume) {
    return `
      <header class="template-header">
        <div>
          <h1>${escapeHtml(resume.fullName || "Your Name")}</h1>
          <p class="template-role">${escapeHtml(resume.jobTitle || "Your Role")}</p>
        </div>
        <div class="template-contact">
          ${resume.email ? `<span>${escapeHtml(resume.email)}</span>` : ""}
          ${resume.phone ? `<span>${escapeHtml(resume.phone)}</span>` : ""}
          ${resume.website ? `<span>${escapeHtml(resume.website)}</span>` : ""}
          ${resume.linkedin ? `<span>${escapeHtml(resume.linkedin)}</span>` : ""}
          ${resume.address ? `<span>${escapeHtml(resume.address)}</span>` : ""}
        </div>
      </header>
    `;
  }

  function renderSummarySection(resume) {
    if (!resume.visibleSections.includes("summary")) {
      return "";
    }

    return `
      <section class="template-section">
        <h2>Professional Summary</h2>
        <p>${escapeHtml(resume.summary || "Add a short summary to describe your work and strengths.")}</p>
      </section>
    `;
  }

  function renderListSection(title, items, key, visibleSections) {
    if (!visibleSections.includes(key)) {
      return "";
    }

    if (!items.length) {
      return `
        <section class="template-section">
          <h2>${escapeHtml(title)}</h2>
          <p>Add ${escapeHtml(title.toLowerCase())} here.</p>
        </section>
      `;
    }

    return `
      <section class="template-section">
        <h2>${escapeHtml(title)}</h2>
        <ul class="template-list">
          ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </section>
    `;
  }

  function extractKeywords(text) {
    const words = String(text ?? "")
      .toLowerCase()
      .match(/[a-z][a-z0-9.+#/-]{2,}/g) || [];
    const filtered = words.filter((word) => !new Set([
      "with", "that", "from", "this", "your", "have", "will", "been", "were", "their", "they", "them",
      "about", "into", "over", "under", "after", "before", "using", "used", "build", "work", "role", "team",
    ]).has(word));
    return [...new Set(filtered)];
  }

  function analyzeResumeMatch(resumeInput, jobDescription) {
    const resume = normalizeResume(resumeInput);
    const jdKeywords = extractKeywords(jobDescription);
    const resumeText = [
      resume.fullName,
      resume.jobTitle,
      resume.summary,
      ...resume.skills,
      ...resume.experience,
      ...resume.education,
      ...resume.achievements,
    ].join(" ").toLowerCase();

    const matchedKeywords = jdKeywords.filter((keyword) => resumeText.includes(keyword));
    const missingKeywords = jdKeywords.filter((keyword) => !resumeText.includes(keyword)).slice(0, 12);
    const matchedCount = matchedKeywords.length;
    const keywordScore = jdKeywords.length ? Math.round((matchedCount / jdKeywords.length) * 50) : 20;
    const sectionScore = Math.round((resume.visibleSections.length / sectionKeys.length) * 20);
    const contentScore = Math.min(20, [
      resume.summary ? 5 : 0,
      resume.skills.length ? 5 : 0,
      resume.experience.length ? 5 : 0,
      resume.education.length ? 5 : 0,
    ].reduce((sum, value) => sum + value, 0));
    const titleScore = resume.jobTitle ? 10 : 0;
    const atsScore = Math.min(100, keywordScore + sectionScore + contentScore + titleScore);

    return {
      atsScore,
      matchedKeywords,
      missingKeywords,
      suggestions: buildSuggestions(resume, missingKeywords),
    };
  }

  function analyzePageFit(resumeInput) {
    const original = normalizeResume(resumeInput);
    const fitted = compressResumeForTarget(original);
    const estimatedOriginalPages = estimateResumePages(original);
    const estimatedFittedPages = estimateResumePages(fitted);
    const targetPages = Number(original.pageTarget);
    const overflow = Math.max(0, estimatedFittedPages - targetPages);

    return {
      targetPages,
      estimatedOriginalPages,
      estimatedFittedPages,
      overflow,
      fitMode: original.fitMode,
      recommendations: buildFitRecommendations(original, overflow),
    };
  }

  function buildFitRecommendations(resume, overflow) {
    const notes = [];
    if (overflow > 0) {
      notes.push("Hide less important sections or keep only the most relevant bullets for this role.");
      notes.push("Reduce older experience points and keep recent high-impact achievements.");
    }
    if (resume.pageTarget === "1") {
      notes.push("For a 1-page resume, keep summary short and prioritize recent experience.");
    } else {
      notes.push("For a 2-page resume, keep the second page focused on strong supporting details only.");
    }
    return notes.slice(0, 3);
  }

  function buildSuggestions(resume, missingKeywords) {
    const suggestions = [];

    if (!resume.summary) {
      suggestions.push("Add a summary with your target role, years of experience, and top skills.");
    }

    if (missingKeywords.length > 0) {
      suggestions.push(`Add keywords from the job description such as: ${missingKeywords.slice(0, 5).join(", ")}.`);
    }

    if (resume.experience.length < 3) {
      suggestions.push("Add more experience bullets with measurable outcomes and tools used.");
    }

    if (!resume.skills.length) {
      suggestions.push("Add a dedicated skills section using exact technology and domain keywords.");
    }

    return suggestions.slice(0, 4);
  }

  function rewriteBullet(text) {
    const clean = String(text ?? "").trim();

    if (!clean) {
      return "";
    }

    const startsWithVerb = actionVerbs.some((verb) => clean.toLowerCase().startsWith(verb.toLowerCase()));
    const sentence = clean.endsWith(".") ? clean.slice(0, -1) : clean;

    if (startsWithVerb) {
      return sentence;
    }

    return `${actionVerbs[Math.abs(hashString(clean)) % actionVerbs.length]} ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
  }

  function rewriteBullets(lines) {
    return normalizeLines(lines).map(rewriteBullet);
  }

  function hashString(value) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = ((hash << 5) - hash) + value.charCodeAt(index);
      hash |= 0;
    }
    return hash;
  }

  function importResumeData(rawText) {
    const trimmed = String(rawText ?? "").trim();

    if (!trimmed) {
      return normalizeResume({});
    }

    try {
      const parsed = JSON.parse(trimmed);
      return normalizeResume(parsed);
    } catch (error) {
      const lines = splitLines(trimmed);
      return normalizeResume({
        fullName: lines[0] || "",
        jobTitle: lines[1] || "",
        summary: lines.slice(2, 5).join(" "),
        experience: lines.slice(5, 9),
        skills: lines.slice(9, 13),
      });
    }
  }

  function createSampleResume() {
    return normalizeResume({
      fullName: "Ananya Rao",
      jobTitle: "Product Designer",
      email: "ananya.rao@email.com",
      phone: "+91 98765 43210",
      website: "ananyarao.design",
      linkedin: "linkedin.com/in/ananyarao",
      address: "Bengaluru, India",
      summary: "Product designer with 6+ years of experience creating intuitive digital experiences, design systems, and cross-functional workflows for fast-moving teams.",
      template: "ats",
      accentColor: "#111111",
      skills: ["Product design", "Figma", "Design systems", "UX research", "Prototyping"],
      experience: [
        "Led product design for a multi-team SaaS platform",
        "Built a design system used across three product squads",
        "Improved onboarding conversion by 18 percent",
      ],
      education: ["B.Des in Visual Communication - NID", "Google UX Design Certificate"],
      achievements: ["Speaker at DesignUp 2025", "Mentored 12 junior designers across two cohorts"],
      visibleSections: sectionKeys,
    });
  }

  const api = {
    analyzeResumeMatch,
    createSampleResume,
    deleteResume,
    duplicateResume,
    analyzePageFit,
    escapeHtml,
    extractKeywords,
    getTemplateLabel,
    importResumeData,
    normalizeResume,
    renderResumeCard,
    renderResumePreview,
    rewriteBullet,
    rewriteBullets,
    sectionKeys,
    splitLines,
    upsertResume,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  globalScope.ResumeCore = api;
})(typeof window !== "undefined" ? window : globalThis);
