import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDPetTeamUnlock {
	/**ID*/
	id,
	/**解锁id*/
	unlockid,

	/**枚举数量*/
	EnumCount
}



export class CDPetTeamUnlock{
	/**ID*/
	public id: number;
	/**解锁id*/
	public unlockid: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDPetTeamUnlock.id: return this.id;
			case E_CDPetTeamUnlock.unlockid: return this.unlockid;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDPetTeamUnlock.id: this.id = v; break;
			case E_CDPetTeamUnlock.unlockid: this.unlockid = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDPetTeamUnlock> = new HashMap<number, CDPetTeamUnlock>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDPetTeamUnlock[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDPetTeamUnlock();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].unlockid = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDPetTeamUnlock{
		return this.datas ? this.datas.get(id) : null;
	}
}
