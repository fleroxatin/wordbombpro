const cat = '<path d="M20 71 18 25q1-9 9-5l20 14q12-3 23 0l21-13q7-4 8 4L97 66q8 38-38 39Q12 106 20 71" fill="#ff9942"/><path d="m26 32 2 15 11-6zm63 0-13 9 11 6Z" fill="#fb736a" stroke="none"/><path d="M48 36l2 9m9-11v10m10-8-2 9" stroke="#bf552f"/><path d="M22 83Q60 54 96 83 90 103 59 103 26 102 22 83" fill="#fff2d4" stroke="none"/><path d="m54 67 6 4 5-4Z" fill="#241e2e"/><path d="M47 75q5 7 13-2 7 8 13 2M9 66l13 3m-9 10 10-3m73-7 13-3M95 76l10 3" fill="none"/>'
const bunny = '<path d="M33 50Q8 5 31 4 48 3 54 42h10Q76-5 94 5 109 11 84 51 105 80 86 97 69 111 35 102 3 90 33 50Z" fill="#ffe9ec"/><path d="M40 41Q24 10 34 15 39 17 47 40M74 41Q83 12 90 15L81 45" fill="#ff8aad" stroke="none"/><path d="M49 77q8 7 11-2 4 9 12 1" fill="none"/><path d="M57 70l3 2 3-2"/>'
const penguin = '<path d="M19 78Q17 31 52 24l-7-10 15 6 8-11 3 15q30 5 31 55 0 25-42 26T19 78Z" fill="#423b66"/><path d="M24 79Q25 34 60 50 94 33 96 79 95 102 60 103T24 79" fill="#fff7ef" stroke="none"/><path d="m46 74 14-7 14 7-14 9Z" fill="#ffad29"/>'
const frog = '<path d="M15 69Q16 22 41 29q11 1 16 10h6Q79 17 98 38q12 15 8 41-3 23-46 25-47-2-45-35Z" fill="#94dc64"/><path d="M34 78q22 12 52-2" fill="none"/><circle cx="39" cy="51" r="13" fill="white"/><circle cx="81" cy="51" r="13" fill="white"/>'
const robot = '<path d="M60 14v21"/><circle cx="60" cy="15" r="7" fill="#ff7d86"/><rect x="12" y="34" width="96" height="67" rx="21" fill="#fdf5e6"/><rect x="20" y="46" width="80" height="40" fill="#39334c" rx="16"/><path d="M38 61v9m44-9v9m-27-2q5 6 10 0" fill="none" stroke="#75ffdf" stroke-width="6"/>'
const bear = '<g fill="#bf7e51"><circle cx="28" cy="35" r="16"/><circle cx="92" cy="35" r="16"/><rect x="17" y="29" width="86" height="76" rx="37"/></g><ellipse cx="60" cy="77" rx="21" ry="17" fill="#ffdfac" stroke="none"/><path d="m55 70 5 5 6-5zM54 81l6-4 6 4"/>'
const faces=[cat,penguin,bunny,frog,robot,bear]
const colors=['#ffb9a4','#93ceff','#dcb2ff','#a5ecd9','#ffcb62','#ff94ac']
export const faceCount=faces.length
export function portrait(i){
 const face=Number.isInteger(i)&&faces[i]?i:0
 const eyes=face===3?51:62
 const eyesAndBlush=[39,81].map(x=>'<ellipse cx="'+x+'" cy="'+eyes+'" rx="5.7" ry="7.5" fill="#292338"/><circle cx="'+(x+1.5)+'" cy="'+(eyes-2.5)+'" r="1.9" fill="#fff"/><ellipse cx="'+(x<60?x-5:x+5)+'" cy="'+(face===3?70:74)+'" rx="7" ry="3.8" fill="#ff7790" opacity=".8"/>').join('')
 return '<svg viewBox="0 0 120 120" aria-hidden="true" class="portrait" style="background:'+colors[face]+'"><g stroke="#241f32" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+faces[face]+'</g>'+(face===4?'':eyesAndBlush)+'</svg>'
}
export const heart=(empty=false)=>'<svg viewBox="0 0 32 30" class="heart" aria-hidden="true"><path d="M16 28 4 16C-5 5 8-3 16 6 24-3 37 5 28 16Z" stroke="#241f32" stroke-width="3" stroke-linejoin="round" fill="'+(empty?'#ede0bc':'#ff4d64')+'"/>'+(empty?'':'<path d="M7 11q0-4 4-4" stroke="#ffdddd" stroke-width="2.5" fill="none" stroke-linecap="round"/>')+'</svg>'
