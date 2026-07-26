import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatsById } from "../formats";
import { convertZoomRecording } from "./zoom";

const {
	deleteFileMock,
	execMock,
	offMock,
	onMock,
	readFileMock,
	writeFileMock,
} = vi.hoisted(() => ({
	deleteFileMock: vi.fn(),
	execMock: vi.fn(),
	offMock: vi.fn(),
	onMock: vi.fn(),
	readFileMock: vi.fn(),
	writeFileMock: vi.fn(),
}));

vi.mock("./ffmpeg", () => ({
	getFfmpeg: vi.fn(async () => ({
		deleteFile: deleteFileMock,
		exec: execMock,
		off: offMock,
		on: onMock,
		readFile: readFileMock,
		writeFile: writeFileMock,
	})),
}));

const HEADER = 0x2c05f158;
const TRAILER = 0x84ad52e2;

function align4(value: number) {
	return Math.ceil(value / 4) * 4;
}

function videoPacket(id: number, timestamp: number) {
	const property = new Uint8Array(24);
	const propertyView = new DataView(property.buffer);
	propertyView.setInt32(0, id, true);
	propertyView.setInt32(8, 640, true);
	propertyView.setInt32(12, 360, true);
	const data = new Uint8Array([
		0, 0, 0, 1, 0x67, 0x64, 0, 0x1e, 0, 0, 0, 1, 0x68, 0xee, 0x3c, 0x80, 0, 0,
		0, 1, 0x65, 0x88, 0x84,
	]);
	const output = new Uint8Array(
		4 + 48 + align4(property.length) + align4(data.length) + 4,
	);
	const view = new DataView(output.buffer);
	view.setUint32(0, HEADER, true);
	view.setInt32(4, 0x10, true);
	view.setBigInt64(12, BigInt(timestamp), true);
	view.setBigInt64(20, -1n, true);
	view.setInt32(36, data.length, true);
	view.setInt32(40, property.length, true);
	output.set(property, 52);
	output.set(data, 52 + align4(property.length));
	view.setUint32(output.length - 4, TRAILER, true);
	return output;
}

function twoTrackRecording() {
	const packets = [videoPacket(1, 1_000), videoPacket(2, 1_020)];
	const output = new Uint8Array(
		1_024 + packets.reduce((sum, packet) => sum + packet.length, 0),
	);
	const view = new DataView(output.buffer);
	view.setUint32(0, HEADER, true);
	view.setUint32(4, TRAILER, true);
	view.setUint32(36, 1_024, true);
	let offset = 1_024;
	for (const packet of packets) {
		output.set(packet, offset);
		offset += packet.length;
	}
	return output;
}

beforeEach(() => {
	deleteFileMock.mockReset().mockResolvedValue(undefined);
	execMock.mockReset().mockResolvedValueOnce(1).mockResolvedValueOnce(0);
	offMock.mockReset();
	onMock.mockReset();
	readFileMock.mockReset().mockResolvedValue(new Uint8Array([0, 1, 2, 3]));
	writeFileMock.mockReset().mockResolvedValue(undefined);
});

describe("Zoom FFmpeg recovery", () => {
	it("retries a single viable track when gallery assembly fails", async () => {
		const mp4 = formatsById.get("mp4");
		if (!mp4) throw new Error("MP4 format is missing");
		const file = new File(
			[twoTrackRecording()],
			"double_click_to_convert_01.zoom",
		);

		const result = await convertZoomRecording(file, mp4, 90);

		expect(result.size).toBe(4);
		expect(execMock).toHaveBeenCalledTimes(2);
		const firstCommand = execMock.mock.calls[0][0] as string[];
		const retryCommand = execMock.mock.calls[1][0] as string[];
		expect(
			firstCommand.filter((argument) => argument.endsWith(".h264")),
		).toHaveLength(2);
		expect(
			retryCommand.filter((argument) => argument.endsWith(".h264")),
		).toHaveLength(1);
		expect(retryCommand).toContain("+genpts+discardcorrupt");
		expect(retryCommand).toContain("copy");
	});
});
