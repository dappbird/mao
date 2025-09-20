import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDMissionRandom {
	/**序号*/
	id,
	/**等级要求*/
	level,
	/**任务组*/
	missionId,

	/**枚举数量*/
	EnumCount
}



export class CDMissionRandom{
	/**序号*/
	public id: number;
	/**等级要求*/
	public level: number;
	/**任务组*/
	public missionId: number[];


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDMissionRandom.id: return this.id;
			case E_CDMissionRandom.level: return this.level;
			case E_CDMissionRandom.missionId: return this.missionId;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDMissionRandom.id: this.id = v; break;
			case E_CDMissionRandom.level: this.level = v; break;
			case E_CDMissionRandom.missionId: this.missionId = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDMissionRandom> = new HashMap<number, CDMissionRandom>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDMissionRandom[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDMissionRandom();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].level = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].missionId = [];
			const attrArray = list[i].missionId;
			const arraySize = byte.readInt32();
			for (let j = 0; j < arraySize; j++) {
				attrArray[j] = byte.readInt32();
			}
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDMissionRandom{
		return this.datas ? this.datas.get(id) : null;
	}
}
