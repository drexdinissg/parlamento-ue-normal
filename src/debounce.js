const debounce = (fn, ms)=>{ 
	let t; 
	return (...a)=>{ 
		clearTimeout(t); 
		t=setTimeout(()=>fn(...a), ms); 
	} 
};
const onType = debounce(term => doSearch(term), 400);

const input = document.querySelector('#q');
input.addEventListener('input', e => onType(e.target.value));
input.addEventListener('keydown', e => { 
	if (e.key === 'Enter') doSearch(input.value); 
});
