import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDPetWakeStage {
	/**阶段*/
	id,
	/**名称*/
	name,
	/**阶段初始等级*/
	startLevel,
	/**阶段满级等级*/
	endLevel,
	/**阶段觉醒等级*/
	wakeLevel,

	/**枚举数量*/
	EnumCount
}



export class CDPetWakeStage{
	/**阶段*/
	public id: number;
	/**名称*/
	public name: number;
	/**阶段初始等级*/
	public startLevel: number;
	/**阶段满级等级*/
	public endLevel: number;
	/**阶段觉醒等级*/
	public wakeLevel: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDPetWakeStage.id: return this.id;
			case E_CDPetWakeStage.name: return this.name;
			case E_CDPetWakeStage.startLevel: return this.startLevel;
			case E_CDPetWakeStage.endLevel: return this.endLevel;
			case E_CDPetWakeStage.wakeLevel: return this.wakeLevel;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDPetWakeStage.id: this.id = v; break;
			case E_CDPetWakeStage.name: this.name = v; break;
			case E_CDPetWakeStage.startLevel: this.startLevel = v; break;
			case E_CDPetWakeStage.endLevel: this.endLevel = v; break;
			case E_CDPetWakeStage.wakeLevel: this.wakeLevel = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDPetWakeStage> = new HashMap<number, CDPetWakeStage>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDPetWakeStage[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDPetWakeStage();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].startLevel = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].endLevel = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].wakeLevel = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDPetWakeStage{
		return this.datas ? this.datas.get(id) : null;
	}
}
