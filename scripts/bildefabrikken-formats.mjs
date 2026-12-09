// Explicit conservative format allowlists, not a provider capability discovery service.
// Sources: OpenAI Image API and Runway GPT Image 2.6 size/pricing tables.
const openai=new Set(['1024x1024','1536x1024','1024x1536','2048x2048','2048x1152','1152x2048','1920x1920','1920x1280','1280x1920','2560x1440','1440x2560']);
const runway=new Set(['1920x1920','1920x1280','1280x1920','2560x1440','1440x2560','2560x2560','2560x1712','1712x2560']);
export function supportsSize(provider,size){return (provider==='openai'?openai:provider==='runway'?runway:new Set()).has(size);}
export function dimensions(size){
 if(!openai.has(size)&&!runway.has(size))throw new Error('Unsupported image size');
 return size.split('x').map(Number);
}
export function projectFormat(project,provider){
 if(!['openai','runway'].includes(provider))throw new Error('Unknown provider');
 const profiles={
  fysen:{size:provider==='openai'?'2048x2048':'2560x2560',background:'transparent'},
  historygo:{size:provider==='openai'?'1536x1024':'1920x1280',background:'transparent'},
  paradisavisa:{size:provider==='openai'?'2048x1152':'2560x1440',background:'opaque'},
  paradispartiet:{size:provider==='openai'?'2048x1152':'2560x1440',background:'opaque'},
  aha:{size:provider==='openai'?'1024x1024':'1920x1920',background:'opaque'}
 };
 if(!Object.hasOwn(profiles,project))throw new Error('Unknown project');
 return profiles[project];
}
export function validateProjectFormat(project,provider,size,background){
 projectFormat(project,provider);
 if(!supportsSize(provider,size)||!['opaque','transparent'].includes(background))throw new Error('Unsupported provider format');
 const [w,h]=dimensions(size);
 if(project==='fysen'&&(w<1600||h<1600||background!=='transparent'||w!==h))throw new Error('Fysen requires a transparent square native master >=1600px');
 if(project==='historygo'&&background!=='transparent')throw new Error('History Go map artwork requires transparency');
 if(project==='paradisavisa'&&(w*9!==h*16||background!=='opaque'))throw new Error('Paradisavisa default editorial format requires opaque 16:9');
 return {width:w,height:h};
}
