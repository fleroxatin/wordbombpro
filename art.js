const palette=['#523e66','#42597a','#904b6c','#37745e','#8f643a','#706287']
export const faceCount=palette.length
export function portrait(i){
 const color=palette[Number.isInteger(i)?i:0]||palette[0]
 return '<svg class="portrait" viewBox="0 0 48 48" aria-hidden="true" style="color:'+color+'"><rect width="48" height="48" fill="#888"/><path fill="currentColor" d="M11 37q1-7 11-10l-2-2q-2-1-2-5l-1-2 1-2q-1-7 6-7t6 7l1 2-1 2q0 4-2 5l-2 2q10 3 11 10Z"/><path fill="#35293d" opacity=".22" d="M24 9q7 0 6 7l1 2-1 2q0 4-2 5l-2 2q10 3 11 10H24Z"/></svg>'
}
export const heart='<svg class="life" aria-hidden="true" viewBox="0 0 26 25"><path d="M13 24C9 20 1 15 1 8Q1 0 8 1q4 0 5 5Q16 0 20 1q6 0 5 8-1 7-12 15" fill="#dd2760"/><path d="M13 22C11 18 4 15 4 9S10 1 13 7Q18 0 23 5q4 7-10 17" fill="#ff3855"/><path d="M13 23 8 13l5-7 4 8Z" fill="#ff579a"/><path d="M4 4Q10-2 12 6L8 10Z" fill="#fe788a"/><path d="m14 7 6-5 4 5-7 7Z" fill="#ff222a"/></svg>'
export const skull='<svg class="life" aria-hidden="true" viewBox="0 0 28 28"><g stroke="#e6d9e9" stroke-width="3"><path d="M3 4 25 24M3 24 25 4"/><path stroke-linecap="round" stroke-width="5" d="M3 6 5 3m18 0 2 3M3 22l2 3m18 0 2-3"/></g><path fill="#e5d6de" d="M5 13C4 0 24 0 23 13l-4 5-1 6-2-2-2 2-2-2-2 2-1-6Z"/><g fill="#322641"><circle cx="10" cy="13" r="3"/><circle cx="18" cy="13" r="3"/><path d="m14 16 2 4h-4Z"/></g></svg>'
