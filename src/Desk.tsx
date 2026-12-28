export function icon(key:string){
 const paths:Record<string,string>={
      back:'M20 12H4m7-7-7 7 7 7',down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
      print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
      nav:'M3 4h18v16H3zM9 4v16M6 8h.1M6 12h.1',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
      plus:'M5 12h14M12 5v14',minus:'M5 12h14',width:'M3 5v14M21 5v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
      fit:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M9 7h6v10H9z',
      turn:'M20 10a8 8 0 1 1-2-4l2 2m0-6v6h-6',
      eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      send:'M3 10 21 3l-7 18-3-8-8-3Zm8 3L21 3',close:'M6 6l12 12M18 6 6 18',
      people:'M14 20v-2a5 4 0 0 0-5-4H7a5 4 0 0 0-5 4v2M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q5 0 5 6',
      person:'M14 20v-2a5 4 0 0 0-5-4H7a5 4 0 0 0-5 4v2M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M15 11l2 2 5-5',
      circle:'M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
      news:'M3 9h5l12-5v16L8 15H3zM8 9v6l2 6H6l-2-6',archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
      pin:'M4 4h16v16H4zM8 8h8v4H8zM8 16h5',pen:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
      file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5'
    };
const icons:Record<string,string>={
      chart:'M3 3v18h18M7 16v-5m5 5V6m5 10V9',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
      waiting:'M5 3h14M5 21h14M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4',
      menu:'M3 6h18M3 12h18M3 18h18',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      action:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 7v5l3 2',
      inbox:'M3 13l3-9h12l3 9v6H3zM3 13h5l2 3h4l2-3h5',
      all:'M3 5h7l2 2h9v13H3zM3 11h18',acknowledged:'M21 12a9 9 0 1 1-9-9M8 11l4 4 9-10',
      bell:'M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20h4',
      search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
      calendar:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h3',link:'M11 13l2-2m-4 4 6-6M11 5l2-2a6 6 0 0 1 8 8l-3 3M6 10l-3 3a6 6 0 0 0 8 8l2-2',
      logout:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',gear:'M4 8l4-4 3 1 3-1 5 3v4l2 3-3 5h-4l-3 2-5-3v-3l-3-3zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      filter:'M4 5h16M7 12h10M10 19h4',leaf:'M19 3C18 6 3 1 4 13c1 10 18 9 15-10M4 21l11-11',
      clip:'M8 13l7-7a3 3 0 0 1 4 4L9 20a5 5 0 0 1-7-7L13 2M6 16l9-9'
    };

 return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[key]||paths[key]}/></svg>
}
