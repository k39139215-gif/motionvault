import { z } from 'zod';

export const motionSchema = z.object({
  version: z.literal('motionvault-motion-1'),
  name: z.string().max(160),
  source: z.string().max(4096),
  capturedAt: z.string(),
  intent: z.enum(['hover','click','loop']).optional(),
  hoverRecording: z.object({method:z.literal('computed-samples'),intervalMs:z.number().min(16).max(1000),enterMs:z.number().min(1).max(5000),leaveMs:z.number().min(1).max(2000),tracks:z.number().int().min(1).max(600),tooltips:z.number().int().min(0).max(4),menus:z.number().int().min(0).max(4).optional(),popups:z.number().int().min(0).max(4).optional()}).refine(v=>v.tooltips+(v.menus||0)+(v.popups||0)<=4,'At most four related overlays are supported').optional(),
  clickRecording: z.object({method:z.literal('computed-samples'),intervalMs:z.number().min(16).max(1000),activateMs:z.number().min(1).max(5000),releaseMs:z.number().min(0).max(2000),tracks:z.number().int().min(1).max(600),playback:z.enum(['repeat','toggle']),overlays:z.number().int().min(0).max(4)}).refine(v=>v.playback!=='toggle'||v.releaseMs>0,'Toggle needs a closing transition').optional(),
  html: z.string().max(1_000_000),
  css: z.string().max(10_000_000),
  width: z.number().min(1).max(10000),
  height: z.number().min(1).max(10000),
  stats: z.object({ nodes: z.number(), rules: z.number(), keyframes: z.number(), hoverRules: z.number(), inaccessibleSheets: z.number() }),
  assets: z.array(z.object({url:z.string().max(4096),status:z.enum(['embedded','unavailable','skipped']),bytes:z.number().min(0)})).max(100).default([]),
  viewport: z.object({width:z.number(),height:z.number()}).optional(),
  fidelity: z.enum(['source-css','partial']).default('partial'),
  warnings: z.array(z.string().max(1000)).max(100),
  animations: z.array(z.object({
    target: z.string().max(160),
    keyframes: z.array(z.record(z.string().max(80), z.union([z.string().max(10000), z.number(), z.null()]))).max(500),
    timing: z.object({ duration: z.number().min(0).max(3_600_000), delay: z.number().min(-3_600_000).max(3_600_000), iterations: z.union([z.number().min(0).max(100000), z.literal('Infinity')]), easing: z.string().max(200), direction: z.enum(['normal','reverse','alternate','alternate-reverse']), fill: z.enum(['none','forwards','backwards','both','auto']) }),
  })).max(100),
});
export type MotionPackage = z.infer<typeof motionSchema>;

