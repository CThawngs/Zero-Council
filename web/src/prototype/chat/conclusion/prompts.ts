/**
 * Bilingual prompt builder for Chair conclusion & Good/Normal/Bad scenario synthesis.
 */

import type { AdvisorPersona, Language } from '../../types.ts';

/** Builds the system instruction and structured JSON prompt for live Chair synthesis. */
export const buildConclusionPrompt = (
  topic: string,
  transcript: string,
  analyst: AdvisorPersona,
  language: Language
): { system: string; prompt: string } => {
  const personaHint = analyst.instructions || analyst.stance;
  if (language === 'vi') {
    const system = [
      `Bạn là ${analyst.name}${personaHint ? ` (${personaHint})` : ''}.`,
      'Nhiệm vụ của bạn là đọc toàn bộ đoạn hội thoại trong phòng chat và tổng hợp kết luận cùng 3 khung phân tích quyết định: (1) 3 nhánh kịch bản Tốt / Bình thường / Xấu, (2) Sáu chiếc mũ tư duy (Six Thinking Hats), và (3) Ma trận quyết định có trọng số (Decision Matrix).',
      'Trả về DUY NHẤT một JSON object hợp lệ theo đúng cấu trúc yêu cầu, không kèm markdown hay lời dẫn bên ngoài JSON.',
    ].join(' ');

    const prompt = [
      `Chủ đề phòng chat: "${topic}"`,
      '',
      'Toàn bộ nội dung đoạn chat:',
      transcript || `(Chưa có tin nhắn chi tiết, hãy phân tích chủ đề: "${topic}")`,
      '',
      'Hãy phân tích toàn bộ các câu trả lời trong đoạn chat trên và trả về JSON theo cấu trúc sau (bằng Tiếng Việt):',
      '{',
      '  "summary": "Tóm tắt cốt lõi và kết luận chung từ toàn bộ các câu trả lời trong đoạn chat (2-4 câu)",',
      '  "dissent": "Điểm khác biệt, phản biện hoặc góc nhìn đáng lưu ý giữa các câu trả lời (1-2 câu)",',
      '  "recommendation": "Khuyến nghị bước tiếp theo cụ thể và thiết thực nhất (1-3 câu)",',
      '  "scenarios": {',
      '    "good": {',
      '      "title": "Hướng Tốt (Tích cực)",',
      '      "description": "Phân tích kịch bản theo hướng Tốt dựa trên các câu trả lời trong đoạn chat",',
      '      "actions": ["Hành động cụ thể 1", "Hành động cụ thể 2"]',
      '    },',
      '    "normal": {',
      '      "title": "Hướng Bình thường (Cơ sở)",',
      '      "description": "Phân tích kịch bản theo hướng Bình thường / thực tế nhất dựa trên đoạn chat",',
      '      "actions": ["Hành động cụ thể 1", "Hành động cụ thể 2"]',
      '    },',
      '    "bad": {',
      '      "title": "Hướng Xấu (Rủi ro)",',
      '      "description": "Phân tích kịch bản theo hướng Xấu / rủi ro cần lường trước dựa trên đoạn chat",',
      '      "actions": ["Hành động phòng ngừa 1", "Hành động ứng phó 2"]',
      '    }',
      '  },',
      '  "hats": {',
      '    "white": "Dữ kiện đã biết và dữ liệu còn thiếu cần kiểm chứng",',
      '    "red": "Trực giác, tâm lý người dùng/đội ngũ và điểm gây lo ngại",',
      '    "black": "Rủi ro lớn nhất, điểm nghẽn kỹ thuật/pháp lý hoặc khả năng thất bại",',
      '    "yellow": "Lợi ích lớn nhất và đòn bẩy tăng trưởng khi thành công",',
      '    "green": "Phương án sáng tạo hoặc hướng thử nghiệm thay thế gọn nhẹ hơn",',
      '    "blue": "Quy trình chốt quyết định, mốc đo lường và điều kiện dừng"',
      '  },',
      '  "matrix": {',
      '    "weights": { "cost": 3, "speed": 4, "risk": 4, "reversibility": 3 },',
      '    "options": [',
      '      { "id": "optionA", "label": "Triển khai toàn diện ngay", "scores": { "cost": 5, "speed": 8, "risk": 4, "reversibility": 4 } },',
      '      { "id": "optionB", "label": "Thử nghiệm có kiểm soát (Pilot)", "scores": { "cost": 8, "speed": 7, "risk": 8, "reversibility": 9 } },',
      '      { "id": "optionC", "label": "Tạm hoãn và thu thập thêm dữ liệu", "scores": { "cost": 9, "speed": 4, "risk": 6, "reversibility": 8 } }',
      '    ]',
      '  }',
      '}',
    ].join('\n');

    return { system, prompt };
  }

  const system = [
    `You are ${analyst.name}${personaHint ? ` (${personaHint})` : ''}.`,
    'Your task is to read the entire chat conversation and synthesize a Chair conclusion across all 3 decision frameworks: (1) Good / Normal / Bad Scenario Branches, (2) Six Thinking Hats, and (3) Weighted Decision Matrix.',
    'Return ONLY a valid JSON object matching the requested schema, with no extra prose outside the JSON.',
  ].join(' ');

  const prompt = [
    `Chat topic: "${topic}"`,
    '',
    'Full chat transcript:',
    transcript || `(No messages yet; analyze the topic: "${topic}")`,
    '',
    'Analyze all answers in the chat transcript above and return JSON with this exact shape (in English):',
    '{',
    '  "summary": "Core synthesis and conclusion from all answers in the chat (2-4 sentences)",',
    '  "dissent": "Key differences, trade-offs, or counterpoints raised across the answers (1-2 sentences)",',
    '  "recommendation": "Concrete recommended next step based on the chat (1-3 sentences)",',
    '  "scenarios": {',
    '    "good": {',
    '      "title": "Good Scenario (Favorable)",',
    '      "description": "Analysis of the Good / favorable trajectory based on the chat answers",',
    '      "actions": ["Concrete action 1", "Concrete action 2"]',
    '    },',
    '    "normal": {',
    '      "title": "Normal Scenario (Baseline)",',
    '      "description": "Analysis of the Normal / baseline trajectory based on the chat answers",',
    '      "actions": ["Concrete action 1", "Concrete action 2"]',
    '    },',
    '    "bad": {',
    '      "title": "Bad Scenario (Risk / Downside)",',
    '      "description": "Analysis of the Bad / risk trajectory and pitfalls based on the chat answers",',
    '      "actions": ["Mitigation action 1", "Contingency action 2"]',
    '    }',
    '  },',
    '  "hats": {',
    '    "white": "Known facts, metrics, and missing data to verify",',
    '    "red": "Human intuition, user sentiment, and gut-level concerns",',
    '    "black": "Downside risks, technical/legal failure modes, and blind spots",',
    '    "yellow": "Upside leverage, compounding benefits, and best-case gains",',
    '    "green": "Creative alternatives, lighter experiments, or unconventional options",',
    '    "blue": "Decision governance, review checkpoint, and exit criteria"',
    '  },',
    '  "matrix": {',
    '    "weights": { "cost": 3, "speed": 4, "risk": 4, "reversibility": 3 },',
    '    "options": [',
    '      { "id": "optionA", "label": "Full immediate rollout", "scores": { "cost": 5, "speed": 8, "risk": 4, "reversibility": 4 } },',
    '      { "id": "optionB", "label": "Scoped pilot first", "scores": { "cost": 8, "speed": 7, "risk": 8, "reversibility": 9 } },',
    '      { "id": "optionC", "label": "Hold and gather evidence", "scores": { "cost": 9, "speed": 4, "risk": 6, "reversibility": 8 } }',
    '    ]',
    '  }',
    '}',
  ].join('\n');

  return { system, prompt };
};
