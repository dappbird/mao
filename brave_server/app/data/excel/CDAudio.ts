import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDAudio {
	/**编号*/
	id,
	/**音效名称*/
	name,

	/**枚举数量*/
	EnumCount
}



export class CDAudio{
	/**编号*/
	public id: number;
	/**音效名称*/
	public name: string;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDAudio.id: return this.id;
			case E_CDAudio.name: return this.name;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDAudio.id: this.id = v; break;
			case E_CDAudio.name: this.name = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDAudio> = new HashMap<number, CDAudio>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDAudio[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDAudio();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readString();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDAudio{
		return this.datas ? this.datas.get(id) : null;
	}
}
