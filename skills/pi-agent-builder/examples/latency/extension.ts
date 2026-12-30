import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

export default function (pi: ExtensionAPI) {
	pi.registerTool({
		name: "latency_percentile",
		label: "延迟分位数",
		description: "计算一组非负毫秒数的最近秩分位数。percentile 传 1 到 100 的整数，P90 传 90。仅使用传入的样本。",
		parameters: Type.Object(
			{
				samplesMs: Type.Array(Type.Number({ minimum: 0 }), { maxItems: 1000 }),
				percentile: Type.Integer({ minimum: 1, maximum: 100 }),
			},
			{ additionalProperties: false },
		),
		async execute(_id, { samplesMs, percentile }) {
			const count = samplesMs.length;
			if (count === 0) {
				return {
					content: [{ type: "text", text: `无样本，P${percentile} 无法计算。` }],
					details: { count, percentile, rank: null, valueMs: null },
				};
			}
			// 最近秩从 1 开始，数组下标从 0 开始。
			const rank = Math.ceil((count * percentile) / 100);
			const valueMs = [...samplesMs].sort((a, b) => a - b)[rank - 1];
			return {
				content: [{ type: "text", text: `样本 ${count} 条，升序第 ${rank} 项，P${percentile} = ${valueMs} ms。` }],
				details: { count, percentile, rank, valueMs },
			};
		},
	});
}
