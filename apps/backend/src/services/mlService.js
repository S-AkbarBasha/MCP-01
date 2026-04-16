import { kmeans } from "ml-kmeans";
import * as ss from "simple-statistics";
import { Complaint } from "../models/Complaint.js";

export async function detectHotspots(clusterCount = 3) {
  const complaints = await Complaint.find({}, { location: 1, ward: 1, category: 1, createdAt: 1 }).lean();
  if (complaints.length < clusterCount) {
    return {
      totalComplaints: complaints.length,
      hotspots: [],
      message: "Not enough complaints to detect clusters yet",
    };
  }

  const points = complaints.map((c) => [c.location.lat, c.location.lng]);
  const result = kmeans(points, clusterCount);

  const clusterCounts = result.clusters.reduce((acc, id) => {
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const hotspots = result.centroids.map((centroidPoint, index) => {
    const point = Array.isArray(centroidPoint)
      ? centroidPoint
      : centroidPoint.centroid;

    return {
    clusterId: index,
    center: {
      lat: point[0],
      lng: point[1],
    },
    complaintCount: clusterCounts[index] || 0,
    };
  });

  hotspots.sort((a, b) => b.complaintCount - a.complaintCount);
  return { totalComplaints: complaints.length, hotspots };
}

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

export async function predictWardComplaints(ward) {
  const rows = await Complaint.find({ ward }, { createdAt: 1 }).lean();
  if (rows.length < 3) {
    return {
      ward,
      predictedNextWeekComplaints: rows.length,
      confidence: "low",
      reason: "Not enough historical data",
    };
  }

  const countsByWeek = {};
  for (const row of rows) {
    const date = new Date(row.createdAt);
    const key = `${date.getUTCFullYear()}-W${getWeekNumber(date)}`;
    countsByWeek[key] = (countsByWeek[key] || 0) + 1;
  }

  const weeklyCounts = Object.values(countsByWeek);
  const x = weeklyCounts.map((_, i) => i + 1);
  const y = weeklyCounts;

  const lr = ss.linearRegression(x.map((xi, idx) => [xi, y[idx]]));
  const line = ss.linearRegressionLine(lr);
  const nextX = x.length + 1;
  const prediction = Math.max(0, Math.round(line(nextX)));

  return {
    ward,
    historicalWeeks: weeklyCounts.length,
    predictedNextWeekComplaints: prediction,
    confidence: weeklyCounts.length >= 6 ? "medium" : "low",
  };
}

export async function predictResolutionTime(ward) {
  const resolved = await Complaint.find(
    { ward, status: "Resolved", resolvedAt: { $ne: null } },
    { createdAt: 1, resolvedAt: 1 }
  ).lean();

  if (!resolved.length) {
    return {
      ward,
      estimatedResolutionDays: 7,
      confidence: "low",
      reason: "No resolved complaints in this ward yet",
    };
  }

  const durations = resolved.map((item) => {
    const ms = new Date(item.resolvedAt).getTime() - new Date(item.createdAt).getTime();
    return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
  });

  return {
    ward,
    estimatedResolutionDays: Math.round(ss.mean(durations)),
    confidence: durations.length >= 6 ? "medium" : "low",
  };
}
