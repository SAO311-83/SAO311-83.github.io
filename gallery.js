const legacy={'#demos':'bits','#fir-explorer':'filter','#plp-pipeline':'pipeline','#mountaincar':'learning'};
if(legacy[location.hash])location.replace(legacy[location.hash]+'.html');
const mini=document.querySelector('.mini');
for(let i=0;i<36;i++){
 const cell=document.createElement('div');
 if((i+Math.floor(i/6))%2)cell.className='playable';
 if([1,3,5,6,10,15,20,25,29,30,32,34].includes(i))cell.innerHTML='<i class="disc '+(i<18?'white':'red')+'"></i>';
 mini.append(cell)
}
document.querySelectorAll('.art').forEach((a,i)=>{
 const path=['M0 45 H30 V15 H55 V45 H95 V15 H125 V45 H145 V15 H175 V45 H220','M0 30 Q14 -8 28 30 T56 30 T84 30 T112 30 T140 30 T168 30 T196 30 T224 30','M0 30 H220 M45 17 h26 v26 h-26 Z M97 17 h26 v26 h-26 Z M149 17 h26 v26 h-26 Z','M0 9 C60 9 90 80 145 36 S200 9 220 6 M179 15 v-13 h12'][i];
 a.innerHTML='<svg viewBox="0 0 220 60" aria-hidden="true"><path d="'+path+'" fill="var(--tint)" stroke="currentColor" stroke-width="2"/></svg>'
})
