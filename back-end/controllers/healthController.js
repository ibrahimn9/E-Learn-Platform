const { pingDatabase } = require("../utils/dbReady");

/**-----------------------------------------------
 * @desc    Liveness / readiness check for load balancers and monitoring
 * @route   /api/v1/health
 * @method  GET
 * @access  Public
------------------------------------------------*/
const health = async (req, res) => {
  const dbUp = await pingDatabase();
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? "ok" : "degraded",
    database: dbUp ? "up" : "down",
    uptime: Math.round(process.uptime()),
  });
};

module.exports = { health };
