export function substitutePlaceholders(
  content: string,
  values: Record<string, string>,
): string {
  let out = content
  for (const [name, value] of Object.entries(values)) {
    if (!name) continue
    const raw = value ?? ''
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    out = out.replace(new RegExp(`\\*\\*${escaped}\\*\\*`, 'g'), () => raw)
    out = out.replace(new RegExp(`{{\\s*${escaped}\\s*}}`, 'g'), () => raw)
  }
  return out
}

export function buildRulesPlaceholderValues(
  projectData: Record<string, string>,
  bundle: { name: string; domain: string; sphere: string },
): Record<string, string> {
  const domain = bundle.domain.trim()
  const contactEmail = domain ? `contact@${domain}` : ''
  return {
    ...projectData,
    PROJECT_NAME: projectData.PROJECT_NAME?.trim() || bundle.name,
    DOMAIN: domain,
    SPHERE: bundle.sphere.trim(),
    CONTACT_EMAIL: contactEmail,
  }
}
