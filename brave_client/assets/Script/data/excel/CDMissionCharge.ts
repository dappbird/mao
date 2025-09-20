import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDMissionCharge {
	/**标签页id*/
	id,
	/**标签页名称*/
	name,
	/**任务id*/
	missionId,
	/**重置时间/天*/
	time,
	/**背景图*/
	banner,
	/**标题*/
	titile,
	/**内容*/
	desc,

	/**枚举数量*/
	EnumCount
}



export class CDMissionCharge{
	/**标签页id*/
	public id: number;
	/**标签页名称*/
	public name: number;
	/**任务id*/
	public missionId: number[];
	/**重置时间/天*/
	public time: number;
	/**背景图*/
	public banner: string;
	/**标题*/
	public titile: number;
	/**内容*/
	public desc: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDMissionCharge.id: return this.id;
			case E_CDMissionCharge.name: return this.name;
			case E_CDMissionCharge.missionId: return this.missionId;
			case E_CDMissionCharge.time: return this.time;
			case E_CDMissionCharge.banner: return this.banner;
			case E_CDMissionCharge.titile: return this.titile;
			case E_CDMissionCharge.desc: return this.desc;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDMissionCharge.id: this.id = v; break;
			case E_CDMissionCharge.name: this.name = v; break;
			case E_CDMissionCharge.missionId: this.missionId = v; break;
			case E_CDMissionCharge.time: this.time = v; break;
			case E_CDMissionCharge.banner: this.banner = v; break;
			case E_CDMissionCharge.titile: this.titile = v; break;
			case E_CDMissionCharge.desc: this.desc = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDMissionCharge> = new HashMap<number, CDMissionCharge>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDMissionCharge[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDMissionCharge();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].missionId = [];
			const attrArray = list[i].missionId;
			const arraySize = byte.readInt32();
			for (let j = 0; j < arraySize; j++) {
				attrArray[j] = byte.readInt32();
			}
		}
		for (i = 0; i < size; i++) {
			list[i].time = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].banner = byte.readString();
		}
		for (i = 0; i < size; i++) {
			list[i].titile = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].desc = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDMissionCharge{
		return this.datas ? this.datas.get(id) : null;
	}
}
