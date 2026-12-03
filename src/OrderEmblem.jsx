import React from 'react';
import hydraCrest from '../H_alternate_3.webp';

// One source of truth for Hydra's supplied family crest across the site and portal.
export default function OrderEmblem({className=''}) {
 return <img className={className} src={hydraCrest} alt="" aria-hidden="true" draggable="false"/>;
}
