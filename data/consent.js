/**
 * Informed consent, shown before anything is recorded or stored.
 *
 * ⚠ Review this text against your ethics approval before the installation
 * opens. If you change what it says, raise CONSENT_VERSION (e.g. to
 * '2026-12-v2'): every answer records the version its participant agreed to,
 * and the server only accepts the current one.
 *
 * `contact` is shown at the end when filled in (e.g. a project email or
 * "ask the installation staff"). Leave it '' to hide the line.
 */
export const CONSENT_VERSION = '2026-12-v4'; // v4: transcription through QuickRouter by ElevenLabs (scribe_v3)

export const CONSENT = {
  en: {
    title: 'Before you answer',
    lead: 'Human, Perhaps is an art installation and a research project about how people read, write and picture the writer behind words.',
    sections: [
      ['What is collected',
        'If you choose to answer, we keep your spoken answers (the original recording) or your written answers; a machine transcription of anything you record, and any corrections you make to it; any questions you submit yourself; and your age group, the language you use and which questions you answered. We do not ask for your name, email or any contact details. Please do not say or write anything that identifies you or anyone else.'],
      ['How it is kept',
        'Everything is stored in a private, access-controlled database (Supabase). Your visit is given a random code instead of a name. Nothing you record or write is ever shown on this website.'],
      ['Who can see it',
        'Only the research team.'],
      ['Speech to text',
        'To turn speech into text, recordings are sent through an external routing service (QuickRouter) to a speech-recognition model (ElevenLabs). They process the recording only to produce a transcript and are not given your name or anything else about you.'],
      ['Taking part is voluntary',
        'You can skip any question, stop at any time, or not take part at all and still enjoy the installation. If you would like your answers removed later, give the research team the visit code you will see after agreeing.'],
      ['Under 18?',
        'Please take part only with a parent or guardian, who should read this with you and agree on your behalf.'],
    ],
    contact: '',
    agree: 'I agree, and would like to take part',
    decline: 'Not now',
    declined: 'That is fine. You can still read every question; answering stays closed.',
    code: (c) => `Your visit code: ${c}`,
    saving: 'Recording your consent…',
    failed: 'Consent could not be recorded just now. Please try again.',
  },
  zh: {
    title: '回答之前',
    lead: '《人乎？》是一件艺术装置，也是一项研究：关于人们如何阅读、书写，以及如何想象文字背后的那个人。',
    sections: [
      ['会收集什么',
        '如果你选择回答，我们会保存：你说出的回答（原始录音）或写下的回答；录音的机器转写文字，以及你对它所做的修改；你自己提交的问题；以及你的年龄段、使用的语言和回答了哪些问题。我们不会询问你的姓名、邮箱或任何联系方式。请不要说出或写下能识别你或他人身份的信息。'],
      ['如何保存',
        '所有内容都保存在一个私密、受权限控制的数据库（Supabase）中。你的这次参与只用一个随机编号代替姓名。你录下或写下的内容永远不会在这个网站上公开显示。'],
      ['谁能看到',
        '只有研究团队。'],
      ['语音转文字',
        '为了把语音转成文字，录音会经由一个外部转发服务（QuickRouter）发送给语音识别模型（ElevenLabs），仅用于生成文字稿；它们不会得到你的姓名或其他关于你的信息。'],
      ['自愿参与',
        '你可以跳过任何问题，随时停止，也可以不参与，照样欣赏这件装置。如果之后想删除你的回答，请把同意后显示的参与编号告诉研究团队。'],
      ['未满 18 岁？',
        '请在家长或监护人的陪同下参与，由他们和你一起阅读这段说明，并代表你同意。'],
    ],
    contact: '',
    agree: '我同意，并愿意参与',
    decline: '暂不参与',
    declined: '没关系。你仍然可以阅读每一个问题，只是暂时不能作答。',
    code: (c) => `你的参与编号：${c}`,
    saving: '正在记录你的同意……',
    failed: '暂时没能记录你的同意，请再试一次。',
  },
};
