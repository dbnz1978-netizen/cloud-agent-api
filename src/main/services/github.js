async function githubRequest(url, token) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || `GitHub вернул HTTP ${response.status}`;
    throw new Error(message);
  }
  return data;
}

async function checkGitHub(repository, token) {
  if (!repository || !/^[^/\s]+\/[^/\s]+$/.test(repository)) {
    return { ok: false, message: 'Укажите репозиторий в формате владелец/название.' };
  }
  if (!token) return { ok: false, message: 'Не указан GitHub-токен.' };
  try {
    const repo = await githubRequest(`https://api.github.com/repos/${repository}`, token);
    const branch = await githubRequest(`https://api.github.com/repos/${repository}/branches/${encodeURIComponent(repo.default_branch)}`, token);
    return {
      ok: true,
      message: 'Подключение к GitHub подтверждено.',
      repository: repo.full_name,
      visibility: repo.private ? 'private' : 'public',
      defaultBranch: repo.default_branch,
      latestCommit: branch.commit?.sha || null
    };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

module.exports = { githubRequest, checkGitHub };
