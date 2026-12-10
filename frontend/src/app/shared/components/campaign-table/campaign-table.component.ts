
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-campaign-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-table.component.html',
  styleUrls: ['./campaign-table.component.css']
})
export class CampaignTableComponent {

  @Input() campaigns: any[] = [];
  @Input() section: 'all' | 'published' | 'drafts' = 'all';

  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() publish = new EventEmitter<any>();
}