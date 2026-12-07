// A deterministic reference state machine. No language model, vector search or real writes.
export const contacts=[
 {id:'lin-design',name:'林予安',role:'品牌设计师',facts:[{id:'F1',text:'参与过独立品牌视觉与包装设计。',source:'虚构互动记录 A'}]},
 {id:'lin-data',name:'林知远',role:'数据分析师',facts:[{id:'F2',text:'做过零售数据分析，没有包装设计经历。',source:'虚构互动记录 B'}]}
];
export const scenarios={
 clear:{name:'一句话录入',input:'记录一下：今天和品牌设计师林予安聊过，他愿意下周讨论包装设计合作。',intent:'record',candidates:['lin-design'],note:'愿意下周讨论包装设计合作。'},
 ambiguous:{name:'先澄清对象',input:'帮我记一下，今天和小林聊了包装合作，下周继续。',intent:'record',candidates:['lin-design','lin-data'],note:'今天聊过包装合作，下周继续。'},
 create:{name:'新联系人',input:'帮我记一下：今天认识了许澄，是空间设计师，愿意交流展览项目。',intent:'create',candidates:[],note:'空间设计师，愿意交流展览项目。'},
 recommend:{name:'从线索到分析',input:'我在找做过品牌包装的人，已有联系人里谁值得聊聊？',intent:'recommend',candidates:['lin-design','lin-data']},
 failure:{name:'执行失败',input:'记录一下：今天和林予安确认了下周的包装讨论。',intent:'record',candidates:['lin-design'],note:'下周讨论包装。',fail:true}
};
export function createSession(key){if(!scenarios[key])throw Error('Unknown scenario');return {key,status:'idle',target:null,records:[],receipt:null,trace:[],memory:{recent:[],task:null,summary:null},cancelled:false};}
export function run(state){if(state.status!=='idle')return state;const s=scenarios[state.key];const trace=['理解输入：'+s.input,'识别意图：'+(s.intent==='recommend'?'关联分析':'录入信息'),'查找对象与依据：'+(s.candidates.length?s.candidates.join('、'):'未找到已有联系人')];
 let next={...state,trace,memory:{...state.memory,recent:[s.input],task:{intent:s.intent,status:'planning'}}};
 if(s.intent==='recommend')return {...next,status:'completed',trace:[...trace,'按问题筛选：保留有包装设计依据的 F1；F2 不满足条件','只读回答：给出来源与待核实项，不执行写入'],recommendation:{contactId:'lin-design',factIds:['F1'],reason:'已有包装设计经历，可作为沟通起点；当前档期与合作意愿仍需询问。'},memory:{...next.memory,task:{intent:'recommend',status:'completed'}}};
 if(s.intent==='create')return {...next,status:'awaiting_confirmation',trace:[...trace,'预填新联系人：许澄；等待用户确认'],memory:{...next.memory,task:{intent:'create',status:'awaiting_confirmation'}}};
 if(s.candidates.length>1)return {...next,status:'awaiting_choice',trace:[...trace,'多位候选：暂停写入，先确认是哪位'],memory:{...next.memory,task:{intent:'record',status:'awaiting_choice'}}};
 return execute({...next,target:s.candidates[0]});
}
function execute(state){const s=scenarios[state.key];if(s.fail)return {...state,status:'failed',trace:[...state.trace,'执行检查：写入工具返回失败','结果校验：没有写入，不输出“已完成”'],memory:{...state.memory,task:{intent:s.intent,target:state.target,status:'failed'}}};
 const receipt={id:'DEMO-'+state.key,target:state.target,status:'saved'};return {...state,status:'completed',records:[{target:state.target,note:s.note}],receipt,trace:[...state.trace,'执行条件满足：仅执行当前任务一次','工具回执：'+receipt.id,'结果校验：目标与记录一致，显示已保存'],memory:{...state.memory,task:{intent:s.intent,target:state.target,status:'completed',receiptId:receipt.id}}};}
export function choose(state,id){if(state.status!=='awaiting_choice'||!scenarios[state.key].candidates.includes(id))return state;return execute({...state,target:id,trace:[...state.trace,'用户明确对象：'+contacts.find(c=>c.id===id).name]});}
export function confirmCreate(state){if(state.status!=='awaiting_confirmation')return state;return execute({...state,target:'fictional-xu',trace:[...state.trace,'用户确认创建许澄并保存当前记录']});}
export function cancel(state){if(!['awaiting_choice','awaiting_confirmation'].includes(state.status))return state;return {...state,status:'cancelled',cancelled:true,trace:[...state.trace,'用户取消；没有写入'],memory:{...state.memory,task:{...state.memory.task,status:'cancelled'}}};}
export function undo(state){if(!state.receipt||state.status!=='completed')return state;return {...state,status:'undone',records:[],receipt:{...state.receipt,status:'reverted'},trace:[...state.trace,'撤回最近整组行动；示例记录已移除'],memory:{...state.memory,task:{...state.memory.task,status:'undone'}}};}
export function summarize(state){return {...state,memory:{...state.memory,summary:`讨论主题：${scenarios[state.key].intent==='recommend'?'寻找包装设计资源':'记录合作交流'}。任务状态以结构化任务记录为准。`,recent:state.memory.recent.slice(-1)}};}
export function changeTopic(state){return {...state,memory:{...state.memory,recent:[],summary:null},trace:[...state.trace,'切换话题：清空短期指代；任务状态与已有资料保留']};}
export function resolvePronoun(state){if(!state.memory.recent.length||!state.target)return '当前对象不明确，需要重新澄清。';return '当前“他”指向 '+(contacts.find(c=>c.id===state.target)?.name||'许澄')+'；不把这句话当作新增写入请求。';}
