export interface AnalyzedCommit {
  sha: string
  message: string
  additions: number
  deletions: number
  changedFilesCount: number
  authorName: string
  authorEmail: string
  date: Date
  files: {
    filename: string
    status: string
    additions: number
    deletions: number
    changes: number
  }[]
}

export function generateInsightsAndScore(commits: AnalyzedCommit[]) {
  const insights: {
    type: string
    severity: string
    title: string
    description: string
    recommendation: string
  }[] = []

  let score = 100
  let genericMessagesCount = 0
  let largeCommitsCount = 0
  let bugfixCount = 0

  const fileTouchCounts: Record<string, number> = {}
  const genericWords = [
    "update",
    "fix",
    "ajustes",
    "changes",
    "teste",
    "wip",
    "misc",
    "bug",
  ]

  commits.forEach((commit) => {
    const totalChanges = commit.additions + commit.deletions

    if (commit.changedFilesCount > 10 || totalChanges > 400) {
      largeCommitsCount++
    }

    const lowerMessage = commit.message.toLowerCase()
    const isGeneric = genericWords.some(
      (word) => lowerMessage.includes(word) && commit.message.length < 15
    )

    if (commit.message.length < 4 || isGeneric) {
      genericMessagesCount++
    }

    if (
      lowerMessage.includes("fix") ||
      lowerMessage.includes("bug") ||
      lowerMessage.includes("hotfix") ||
      lowerMessage.includes("patch")
    ) {
      bugfixCount++
    }

    commit.files.forEach((file) => {
      if (
        !file.filename.includes("package-lock") &&
        !file.filename.includes("yarn.lock")
      ) {
        fileTouchCounts[file.filename] = (fileTouchCounts[file.filename] || 0) + 1
      }
    })
  })

  const total = commits.length || 1

  const genericRatio = genericMessagesCount / total
  if (genericRatio > 0.2) {
    score -= genericRatio * 20
    insights.push({
      type: "BAD_MESSAGES",
      severity: genericRatio > 0.5 ? "high" : "medium",
      title: "Mensagens de commit vagas",
      description: `${Math.round(genericRatio * 100)}% dos commits tem mensagens genericas ou curtas demais.`,
      recommendation:
        "Tente usar Conventional Commits, por exemplo feat: add login overlay, para explicar o que mudou e por que mudou.",
    })
  }

  const largeRatio = largeCommitsCount / total
  if (largeRatio > 0.1) {
    score -= largeRatio * 30
    insights.push({
      type: "LARGE_COMMITS",
      severity: "high",
      title: "Commits muito grandes",
      description: `Foram detectados ${largeCommitsCount} commits com mais de 400 linhas alteradas ou 10 arquivos ou mais.`,
      recommendation:
        "Quebre suas entregas em partes menores. Commits grandes dificultam code review e aumentam risco de conflito.",
    })
  }

  const bugfixRatio = bugfixCount / total
  if (bugfixRatio > 0.3) {
    score -= 10
    insights.push({
      type: "HIGH_BUGFIX",
      severity: "medium",
      title: "Alto volume de bugfixes",
      description: `Cerca de ${Math.round(bugfixRatio * 100)}% da sua atividade recente e corrigir problemas.`,
      recommendation:
        "Revise se nao ha pressa excessiva na entrega de features ou falta de testes cobrindo os caminhos principais.",
    })
  }

  const highChurnFiles = Object.entries(fileTouchCounts)
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])

  if (highChurnFiles.length > 0) {
    score -= Math.min(20, highChurnFiles.length * 2)
    insights.push({
      type: "HIGH_CHURN",
      severity: highChurnFiles[0][1] >= 5 ? "high" : "medium",
      title: "Retrabalho detectado",
      description: `O arquivo ${highChurnFiles[0][0]} foi modificado ${highChurnFiles[0][1]} vezes recentemente.`,
      recommendation:
        "Arquivos modificados repetidamente podem indicar acoplamento alto ou arquitetura confusa. Considere refatorar e quebrar a responsabilidade.",
    })
  }

  score = Math.max(0, Math.round(score))

  return {
    score,
    insights,
    metrics: { largeCommitsCount, genericMessagesCount, bugfixCount },
  }
}
