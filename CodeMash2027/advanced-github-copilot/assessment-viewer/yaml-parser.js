/* Focused, dependency-free parser for Microsoft Learn ModuleUnit quiz YAML.
   Handles indentation, quoted/plain scalars, YAML block strings, and the
   quiz > questions > choices structure. Not a general-purpose YAML parser. */
(function(root){'use strict';
function scalar(s){s=s.trim();if(s==='true')return true;if(s==='false')return false;if(s==='null'||s==='~')return null;
 if(s.startsWith('"')){try{return JSON.parse(s)}catch(_){return s.slice(1,-1).replace(/\\"/g,'"').replace(/\\\\/g,'\\')}}
 if(s.startsWith("'"))return s.slice(1,-1).replace(/''/g,"'");return s.replace(/\s+#.*$/,'');}
function parse(text){const lines=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');let result={quiz:{questions:[]}},q=null,c=null,context='',block=null,questionIndent=null;
 function set(key,val){if(context==='choice'&&c)c[key]=val;else if(context==='question'&&q)q[key]=val;else if(context==='quiz')result.quiz[key]=val;else result[key]=val;}
 for(let i=0;i<lines.length;i++){const line=lines[i];if(!line.trim()||/^\s*#/.test(line))continue;const indent=line.match(/^ */)[0].length,trim=line.trim();
 if(block&&indent>block.indent){block.lines.push(line.slice(Math.min(line.length,block.base??indent)));if(block.base===null)block.base=indent;continue}
 if(block){block.target[block.key]=block.lines.join('\n');block=null;}
 if(indent===0){context='root';q=null;c=null;}
 if(/^quiz:\s*$/.test(trim)){context='quiz';continue}
 if(/^questions:\s*$/.test(trim)&&indent>0){context='questions';continue}
 if(/^choices:\s*$/.test(trim)&&q){context='choices';continue}
 let match=trim.match(/^-\s+([\w.-]+):\s*(.*)$/);
 if(match){if(context==='questions'||(questionIndent!==null&&indent===questionIndent)){questionIndent=indent;q={choices:[]};result.quiz.questions.push(q);c=null;context='question';}
 else if(context==='choices'||context==='choice'){if(!q)throw Error('Choice without question');c={};q.choices.push(c);context='choice';}
 else continue;
 const target=context==='choice'?c:q;const value=match[2];if(/^[|>][-+]?\s*$/.test(value)){block={target,key:match[1],indent,base:null,lines:[]}}else target[match[1]]=scalar(value);continue;}
 match=trim.match(/^([\w.-]+):(?:\s+(.*))?$/);if(!match)continue;const key=match[1],value=match[2]??'';
 if(key==='quiz'){context='quiz';continue}if(key==='questions'&&indent>0){context='questions';continue}if(key==='choices'&&q){context='choices';continue}
 const target=context==='choice'&&c?c:context==='question'&&q?q:context==='quiz'?result.quiz:result;
 if(/^[|>][-+]?\s*$/.test(value))block={target,key,indent,base:null,lines:[]};else if(value)target[key]=scalar(value);
 }
 if(block)block.target[block.key]=block.lines.join('\n');
 if(!result.quiz.questions.length)throw Error('No quiz.questions found in YAML.');
 for(const [i,question]of result.quiz.questions.entries()){if(!question.content||!Array.isArray(question.choices)||question.choices.length<2)throw Error('Question '+(i+1)+' is missing content or choices.');if(!question.choices.some(x=>x.isCorrect===true))throw Error('Question '+(i+1)+' has no correct answer.');}
 return result;}
 root.LearnQuizYaml={parse};
})(typeof window!=='undefined'?window:globalThis);
