import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { PostPlatform } from '../../posts/entities/post-platform.entity';

@Entity('platform')
export class Platform {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  name: string; // primary key is the name

  @OneToMany(() => PostPlatform, (pp) => pp.platform)
  postPlatforms: PostPlatform[];
}

