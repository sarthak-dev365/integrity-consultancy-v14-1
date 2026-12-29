export function jobLocation(d){return [d.city,d.state].filter(Boolean).join(', ')||d.location||'Location to be confirmed';}
export function jobCompensation(d){return d.salary?[d.salary,d.salaryPeriod].filter(Boolean).join(' / '):'Salary to be discussed';}
export function jobBenefits(d){return 'Accommodation: '+(d.accommodation||'Not specified')+' · Food: '+(d.food||'Not specified');}

export function jobJoining(d){return [d.joiningWindow,d.joining].filter(Boolean).join(' · ');}
