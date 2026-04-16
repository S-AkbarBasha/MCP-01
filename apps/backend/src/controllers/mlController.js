import {
  detectHotspots,
  predictResolutionTime,
  predictWardComplaints,
} from "../services/mlService.js";

export async function getHotspots(req, res) {
  const clusters = Number(req.query.clusters || 3);
  const result = await detectHotspots(clusters);
  return res.json(result);
}

export async function getPredictions(req, res) {
  const ward = req.query.ward || req.user.ward;

  const [nextWeek, resolution] = await Promise.all([
    predictWardComplaints(ward),
    predictResolutionTime(ward),
  ]);

  return res.json({
    ward,
    nextWeekComplaints: nextWeek,
    estimatedResolution: resolution,
  });
}
