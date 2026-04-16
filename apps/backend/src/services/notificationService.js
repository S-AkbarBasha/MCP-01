import nodemailer from "nodemailer";
import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env.js";

let transporter;
let queue;
let worker;
let redisConnection;

function getTransporter() {
  if (transporter) return transporter;

  if (env.smtpHost && env.smtpUser) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return transporter;
}

function getQueue() {
  if (queue) return queue;
  if (!env.redisUrl) return null;

  if (!redisConnection) {
    redisConnection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  }

  queue = new Queue("notifications", { connection: redisConnection });
  return queue;
}

export function startNotificationWorker() {
  if (!env.redisUrl || worker) return;

  if (!redisConnection) {
    redisConnection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  }

  worker = new Worker(
    "notifications",
    async (job) => {
      await sendEmail(job.data);
    },
    { connection: redisConnection }
  );

  worker.on("failed", (job, err) => {
    console.error(`Notification job failed: ${job?.id}`, err.message);
  });
}

export async function sendEmail({ to, subject, text }) {
  const mailer = getTransporter();
  await mailer.sendMail({ from: env.emailFrom, to, subject, text });
}

export async function enqueueEmail(payload) {
  const notificationQueue = getQueue();
  if (!notificationQueue) {
    await sendEmail(payload);
    return;
  }
  await notificationQueue.add("send-email", payload, { attempts: 3, backoff: { type: "fixed", delay: 2000 } });
}
