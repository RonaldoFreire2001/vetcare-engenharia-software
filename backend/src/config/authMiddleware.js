const jwt = require('jsonwebtoken');

function verificarToken(perfisPermitidos = []) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    const bearerMatch = authHeader?.match(/^Bearer\s+(\S+)$/i);
    if (!bearerMatch) {
      return res.status(401).json({ erro: 'Token Bearer não fornecido.' });
    }

    const token = bearerMatch[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.usuario = decoded;

      if (perfisPermitidos.length > 0 && !perfisPermitidos.includes(decoded.perfil)) {
        return res.status(403).json({ erro: 'Acesso negado para o perfil: ' + decoded.perfil });
      }
      next();
    } catch (err) {
      return res.status(401).json({ erro: 'Token inválido ou expirado.' });
    }
  };
}

module.exports = { verificarToken };